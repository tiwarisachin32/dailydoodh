import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { A as Server, B as Plus, Et as Database, P as RefreshCw, T as ShieldAlert, cn as require_react, ct as Info, f as TriangleAlert, mt as HardDrive, sn as Activity, tn as ArrowRight, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { O as getCurrentLocale, P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as adminApi } from "./adminApi-CDAJzWQZ.js";
import { a as formatBytes, p as formatPaiseToInr, s as formatDurationSeconds, u as formatIstDate, x as getCurrentIstMonth } from "./formatters-CO7nw2SC.js";
// src/features/admin/analytics/AdminAnalyticsCharts.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminAnalyticsCharts({ analytics }) {
	const { t } = useTranslation(["admin", "common"]);
	const trends = analytics.revenue.monthlyTrends;
	const maxRevenue = Math.max(1, ...trends.map((tItem) => tItem.verifiedRevenuePaise));
	const maxRegistrations = Math.max(1, ...trends.map((tItem) => tItem.newShopRegistrations));
	const planDistribution = analytics.business.planDistribution;
	const planRevenueMap = new Map(analytics.revenue.planWiseRevenue.map((p) => [p.planId, p]));
	const totalPlanShops = Math.max(1, planDistribution.reduce((sum, p) => sum + p.totalShops, 0));
	const barSlotWidth = 48;
	const chartPaddingX = 24;
	const chartHeight = 148;
	const baselineY = 122;
	const maxBarHeight = 96;
	const svgWidth = Math.max(320, 48 + trends.length * barSlotWidth);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid grid-cols-1 gap-6 xl:grid-cols-12",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			"aria-label": t("admin:charts.trendAria"),
			className: "rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-7",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-base font-semibold text-slate-900",
					children: t("admin:charts.trendTitle")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-0.5 text-xs text-slate-600",
					children: [
						t("admin:charts.trendSubtitlePrefix"),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono font-medium",
							children: "Asia/Kolkata"
						}),
						"."
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-4 text-xs text-slate-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-block h-2.5 w-2.5 rounded-sm bg-teal-700",
							"aria-hidden": "true"
						}), t("admin:charts.legendVerifiedRevenue")]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-block h-2.5 w-2.5 rounded-sm bg-sky-600",
							"aria-hidden": "true"
						}), t("admin:charts.legendNewShops")]
					})]
				})]
			}), trends.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6 text-sm text-slate-500",
				children: t("admin:charts.noTrendBuckets")
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					viewBox: `0 0 ${svgWidth} ${chartHeight}`,
					className: "h-44 w-full min-w-[320px]",
					role: "img",
					"aria-label": t("admin:charts.chartSvgAria"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: chartPaddingX,
							y1: baselineY,
							x2: svgWidth - chartPaddingX,
							y2: baselineY,
							stroke: "#cbd5e1",
							strokeWidth: "1"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: chartPaddingX,
							y1: 26,
							x2: svgWidth - chartPaddingX,
							y2: 26,
							stroke: "#e2e8f0",
							strokeDasharray: "3 3",
							strokeWidth: "1"
						}),
						trends.map((item, idx) => {
							const slotCenter = chartPaddingX + idx * barSlotWidth + barSlotWidth / 2;
							const revHeight = item.verifiedRevenuePaise > 0 ? Math.max(6, Math.round(item.verifiedRevenuePaise / maxRevenue * maxBarHeight)) : 2;
							const regHeight = item.newShopRegistrations > 0 ? Math.max(6, Math.round(item.newShopRegistrations / maxRegistrations * maxBarHeight)) : 2;
							const shortLabel = item.label.split(" ")[0] ?? item.month;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
									x: slotCenter - 13,
									y: baselineY - revHeight,
									width: 11,
									height: revHeight,
									rx: 2,
									fill: item.verifiedRevenuePaise > 0 ? "#0f766e" : "#e2e8f0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [
										item.label,
										":",
										" ",
										formatPaiseToInr(item.verifiedRevenuePaise),
										" (",
										item.verifiedPaymentCount,
										")"
									] })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
									x: slotCenter + 2,
									y: baselineY - regHeight,
									width: 11,
									height: regHeight,
									rx: 2,
									fill: item.newShopRegistrations > 0 ? "#0284c7" : "#e2e8f0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [
										item.label,
										":",
										" ",
										t(item.newShopRegistrations === 1 ? "admin:charts.shopSingular" : "admin:charts.shopPlural", { count: item.newShopRegistrations })
									] })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
									x: slotCenter,
									y: 138,
									textAnchor: "middle",
									fontSize: "10",
									fill: "#475569",
									fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
									children: shortLabel
								})
							] }, item.month);
						})
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 overflow-x-auto border-t border-slate-100 pt-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "text-slate-500",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-1.5 pr-3 font-medium",
								children: t("admin:charts.colMonth")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-1.5 px-3 text-right font-medium",
								children: t("admin:charts.colVerifiedPayments")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-1.5 px-3 text-right font-medium",
								children: t("admin:charts.colCollectedRevenue")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-1.5 pl-3 text-right font-medium",
								children: t("admin:charts.colNewShops")
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100",
						children: trends.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-1.5 pr-3 font-medium text-slate-800",
								children: item.label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-1.5 px-3 text-right font-mono tabular-nums text-slate-600",
								children: item.verifiedPaymentCount
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-1.5 px-3 text-right font-mono font-semibold tabular-nums text-teal-800",
								children: formatPaiseToInr(item.verifiedRevenuePaise)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "py-1.5 pl-3 text-right font-mono font-semibold tabular-nums text-sky-800",
								children: item.newShopRegistrations
							})
						] }, item.month))
					})]
				})
			})] })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			"aria-label": t("admin:charts.planDistAria"),
			className: "rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-base font-semibold text-slate-900",
				children: t("admin:charts.planDistTitle")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-0.5 text-xs text-slate-600",
				children: t("admin:charts.planDistSubtitle")
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 space-y-4",
				children: planDistribution.map((plan) => {
					const sharePercent = Math.round(plan.totalShops / totalPlanShops * 100);
					const rev = planRevenueMap.get(plan.planId);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/50 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-baseline justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-semibold text-slate-900",
										children: plan.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "ml-2 font-mono text-xs text-slate-500",
										children: [formatPaiseToInr(plan.monthlyPricePaise), t("admin:createShopModal.perMo")]
									}),
									!plan.isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-2 text-xs font-medium text-slate-500",
										children: t("admin:charts.archivedTag")
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-mono text-sm font-bold text-slate-900 tabular-nums",
									children: [
										t(plan.totalShops === 1 ? "admin:charts.shopSingular" : "admin:charts.shopPlural", { count: plan.totalShops }),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-normal text-slate-500",
											children: [
												"(",
												sharePercent,
												"%)"
											]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full rounded-full bg-teal-700 transition-all",
									style: { width: `${Math.min(100, sharePercent)}%` }
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2.5 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[11px] text-slate-500",
										children: t("admin:charts.paidLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-teal-800 tabular-nums",
										children: plan.paidActiveShops
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[11px] text-slate-500",
										children: t("admin:charts.trialLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-sky-800 tabular-nums",
										children: plan.trialShops
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[11px] text-slate-500",
										children: t("admin:charts.periodRevLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900 tabular-nums",
										children: formatPaiseToInr(rev?.verifiedRevenueInPeriodPaise ?? 0)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[11px] text-slate-500",
										children: t("admin:charts.estMrrLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900 tabular-nums",
										children: formatPaiseToInr(rev?.projectedMrrPaise ?? 0)
									})] })
								]
							})
						]
					}, plan.planId);
				})
			})]
		})]
	});
}
// src/features/admin/analytics/AdminMonitoringPanels.tsx
function getStorageAlertMeta(alertLevel) {
	switch (alertLevel) {
		case "CRITICAL_90": return {
			levelKey: "CRITICAL_90",
			textColor: "text-red-700",
			barColor: "bg-red-600"
		};
		case "WARNING_80": return {
			levelKey: "WARNING_80",
			textColor: "text-amber-700",
			barColor: "bg-amber-600"
		};
		case "NOTICE_60": return {
			levelKey: "NOTICE_60",
			textColor: "text-amber-700",
			barColor: "bg-amber-500"
		};
		case "NOMINAL": return {
			levelKey: "NOMINAL",
			textColor: "text-emerald-700",
			barColor: "bg-teal-700"
		};
		default: return {
			levelKey: "UNAVAILABLE",
			textColor: "text-slate-600",
			barColor: "bg-slate-400"
		};
	}
}
function StorageMonitoringPanel({ storage, isRefreshing, onRefreshStorage }) {
	const { t } = useTranslation(["admin", "common"]);
	const intlLocale = `${getCurrentLocale()}-u-nu-latn`;
	const [showAllCollections, setShowAllCollections] = (0, import_react.useState)(false);
	const alertMeta = getStorageAlertMeta(storage.quota.alertLevel);
	const alertLabel = t(`admin:monitoring.alertLevels.${alertMeta.levelKey}`);
	const displayedCollections = showAllCollections ? storage.collections : storage.topCollections;
	const barPercent = storage.quota.utilizationPercent !== null ? Math.min(100, Math.max(0, storage.quota.utilizationPercent)) : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": t("admin:monitoring.storageAria"),
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HardDrive, {
						className: "h-4 w-4 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-semibold text-slate-900",
						children: t("admin:monitoring.storageTitle")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-xs text-slate-600",
					children: [
						t("admin:monitoring.storageScopePrefix"),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono font-semibold text-slate-800",
							children: storage.databaseName
						}),
						storage.cache.cachedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							" ",
							"·",
							" ",
							storage.cache.cached ? t("admin:monitoring.scanCached") : t("admin:monitoring.scanLive"),
							" ",
							t("admin:monitoring.scanAt"),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono",
								children: formatIstDate(storage.cache.cachedAt, true)
							}),
							" ",
							"(",
							storage.cache.ttlMinutes,
							"m TTL)"
						] })
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/admin/settings",
						className: "inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50",
						children: t("admin:monitoring.quotaConfigBtn", { mb: storage.quota.configuredQuotaMb })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onRefreshStorage,
						disabled: isRefreshing,
						className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
							className: `h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`,
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isRefreshing ? t("admin:dashboard.refreshing") : t("admin:monitoring.refreshStorage") })]
					})]
				})]
			}),
			!storage.statsAvailable ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5",
				role: "status",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5 text-amber-700",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold",
						children: t("admin:monitoring.unavailableTitle")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-amber-800",
						children: storage.unavailableReason ?? t("admin:monitoring.unavailableDefault")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-amber-800",
						children: t("admin:monitoring.unavailableExplicitNote")
					})
				] })]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-200 bg-slate-50/70 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-baseline justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-medium text-slate-600",
							children: t("admin:monitoring.quotaUtilizationLabel", { mb: storage.quota.configuredQuotaMb })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: `text-sm font-semibold ${alertMeta.textColor}`,
							children: [
								alertLabel,
								" ·",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono tabular-nums",
									children: storage.quota.utilizationPercent !== null ? `${storage.quota.utilizationPercent.toFixed(2)}%` : t("common:actions.unavailable")
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right font-mono text-xs text-slate-700 tabular-nums",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								t("admin:monitoring.dbLogicalPlusIndex"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-900",
									children: formatBytes(storage.measured.atlasM0QuotaFootprintBytes ?? storage.measured.estimatedAtlasFootprintBytes)
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								t("admin:monitoring.dbHeadroom"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-900",
									children: formatBytes(storage.quota.remainingCapacityBytes)
								})
							] })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `h-full rounded-full transition-all ${alertMeta.barColor}`,
								style: { width: `${barPercent}%` }
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-y-0 w-px bg-slate-500/60",
								style: { left: "60%" },
								title: t("admin:monitoring.thresholdsTitle60")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-y-0 w-px bg-amber-700/70",
								style: { left: "80%" },
								title: t("admin:monitoring.thresholdsTitle80")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-y-0 w-px bg-red-700/80",
								style: { left: "90%" },
								title: t("admin:monitoring.thresholdsTitle90")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-1.5 flex justify-between text-[11px] font-mono text-slate-500",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "0 MB" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:monitoring.thresholdsAxis") }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [storage.quota.configuredQuotaMb, " MB"] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-slate-600",
						children: storage.quota.sharedClusterNote
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-white p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: t("admin:monitoring.atlasAccountingTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums",
								children: formatBytes(storage.measured.atlasM0QuotaFootprintBytes ?? storage.measured.estimatedAtlasFootprintBytes)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: t("admin:monitoring.atlasAccountingSub")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-white p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: t("admin:monitoring.logicalBsonTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 font-mono text-lg font-bold text-slate-700 tabular-nums",
								children: formatBytes(storage.measured.logicalDataSizeBytes)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: t("admin:monitoring.logicalBsonSub")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-white p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: t("admin:monitoring.totalIndexTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 font-mono text-lg font-bold text-sky-800 tabular-nums",
								children: formatBytes(storage.measured.indexSizeBytes)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: t("admin:monitoring.collectionsDocsSub", {
									collections: storage.measured.collectionsCount ?? "—",
									docs: storage.measured.totalDocuments?.toLocaleString(intlLocale) ?? "—"
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-white p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: t("admin:monitoring.compressedDiskTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 font-mono text-lg font-bold text-teal-800 tabular-nums",
								children: formatBytes(storage.measured.compressedStorageSizeBytes)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: [
									t("admin:monitoring.diskPlusIndexes"),
									" ",
									formatBytes(storage.measured.compressedDiskFootprintBytes ?? null)
								]
							})
						]
					})
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-sky-200 bg-sky-50/50 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
							className: "text-xs font-semibold uppercase tracking-wide text-sky-900",
							children: t("admin:monitoring.growthTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-xs text-sky-800",
							children: [
								t("admin:monitoring.methodologyLabel"),
								" ",
								storage.growthEstimate.methodology === "OBSERVED_RATE" ? t("admin:monitoring.methodologyObserved") : storage.growthEstimate.methodology === "WORKLOAD_BENCHMARK" ? t("admin:monitoring.methodologyBenchmark") : t("common:actions.unavailable")
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-xs text-sky-900/80",
								children: t("admin:monitoring.estMonthlyGrowth")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-base font-bold text-sky-950 tabular-nums",
								children: [formatBytes(storage.growthEstimate.estimatedMonthlyGrowthBytes), storage.growthEstimate.estimatedMonthlyGrowthBytes !== null && ` ${t("admin:monitoring.perMoSuffix")}`]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-xs text-sky-900/80",
								children: t("admin:monitoring.estMonthsRemaining")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-base font-bold text-sky-950 tabular-nums",
								children: storage.growthEstimate.estimatedMonthsRemaining !== null ? t("admin:monitoring.monthsShortValue", { months: storage.growthEstimate.estimatedMonthsRemaining }) : t("common:actions.unavailable")
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-xs text-sky-900/80",
								children: t("admin:monitoring.projectedQuotaDate")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-base font-bold text-sky-950 tabular-nums",
								children: storage.growthEstimate.projectedUpgradeDateIso ? formatIstDate(storage.growthEstimate.projectedUpgradeDateIso) : storage.growthEstimate.estimatedMonthsRemaining !== null ? t("admin:monitoring.over20Years") : t("common:actions.unavailable")
							})] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2.5 text-xs text-sky-900",
						children: storage.growthEstimate.recommendedTierNote
					})
				]
			}),
			displayedCollections.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-2.5 flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
					className: "text-sm font-semibold text-slate-900",
					children: showAllCollections ? t("admin:monitoring.allCollectionsHeading", { count: storage.collections.length }) : t("admin:monitoring.topCollectionsHeading", { count: displayedCollections.length })
				}), storage.collections.length > 10 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setShowAllCollections((v) => !v),
					className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-slate-50 cursor-pointer",
					children: showAllCollections ? t("admin:monitoring.showTop10") : t("admin:monitoring.viewAllCollections", { count: storage.collections.length })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto rounded-xl border border-slate-200",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "border-b border-slate-200 bg-slate-50 text-slate-600",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 font-semibold",
								children: t("admin:monitoring.colCollection")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 text-right font-semibold",
								children: t("admin:monitoring.colDocs")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 text-right font-semibold",
								children: t("admin:monitoring.colAvgDoc")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 text-right font-semibold",
								children: t("admin:monitoring.colLogicalBson")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 text-right font-semibold",
								children: t("admin:monitoring.colCompressed")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 text-right font-semibold",
								children: t("admin:monitoring.colIndexes")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2.5 text-right font-semibold",
								children: t("admin:monitoring.colDiskIndex")
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100",
						children: displayedCollections.map((col) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50/70",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 font-mono font-medium text-slate-900",
									children: col.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono tabular-nums text-slate-700",
									children: col.documentCount !== null ? col.documentCount.toLocaleString(intlLocale) : t("common:actions.unavailable")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono tabular-nums text-slate-600",
									children: formatBytes(col.avgObjSizeBytes)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono tabular-nums text-slate-600",
									children: formatBytes(col.logicalDataSizeBytes)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono tabular-nums text-teal-800",
									children: formatBytes(col.compressedStorageSizeBytes)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono tabular-nums text-sky-800",
									children: formatBytes(col.indexSizeBytes)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono font-semibold tabular-nums text-slate-900",
									children: formatBytes(col.totalAllocatedBytes)
								})
							]
						}, col.name))
					})]
				})
			})] })
		]
	});
}
function HealthMonitoringPanel({ health }) {
	const { t } = useTranslation(["admin", "common"]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": t("admin:monitoring.healthAria"),
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
						className: "h-4 w-4 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-semibold text-slate-900",
						children: t("admin:monitoring.healthTitle")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-xs text-slate-600",
					children: health.monitoringScopeNote
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right font-mono text-xs text-slate-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						t("admin:monitoring.versionLabel"),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-semibold text-slate-900",
							children: ["v", health.version]
						}),
						" ",
						"(",
						health.environment,
						")"
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						t("admin:monitoring.snapshotLabel"),
						" ",
						formatIstDate(health.timestamp, true)
					] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/60 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 text-xs font-medium text-slate-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, {
									className: "h-3.5 w-3.5 text-slate-500",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:monitoring.serviceReadiness") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `mt-1.5 text-lg font-bold ${health.ready ? "text-emerald-700" : "text-red-700"}`,
								children: health.ready ? t("admin:monitoring.ready200") : t("admin:monitoring.degradedStatus", { status: health.status })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 font-mono text-xs text-slate-600 tabular-nums",
								children: [
									t("admin:monitoring.uptimeLabel"),
									" ",
									formatDurationSeconds(health.uptimeSeconds)
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/60 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 text-xs font-medium text-slate-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, {
									className: "h-3.5 w-3.5 text-slate-500",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:monitoring.mongoConnectivity") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `mt-1.5 text-lg font-bold capitalize ${health.database.ready ? "text-emerald-700" : "text-red-700"}`,
								children: health.database.state
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: [
									health.database.transactionsSupported ? t("admin:monitoring.txEnabled") : t("admin:monitoring.txUnavailable"),
									" ",
									"·",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono",
										children: health.coldStart.dbConnectDurationMs !== null ? t("admin:monitoring.connectTimingMs", { ms: health.coldStart.dbConnectDurationMs }) : t("admin:monitoring.connectTimingNa")
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/60 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-600",
								children: t("admin:monitoring.apiLatencyTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums",
								children: health.apiMetrics.avgLatencyMs !== null ? t("admin:monitoring.avgLatencyMs", { ms: health.apiMetrics.avgLatencyMs }) : t("admin:monitoring.noSamplesYet")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 font-mono text-xs text-slate-600 tabular-nums",
								children: [
									t("admin:monitoring.p95Label"),
									" ",
									health.apiMetrics.p95LatencyMs !== null ? `${health.apiMetrics.p95LatencyMs} ms` : "—",
									" ",
									"· ",
									t("admin:monitoring.maxLabel"),
									" ",
									health.apiMetrics.maxLatencyMs !== null ? `${health.apiMetrics.maxLatencyMs} ms` : "—"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/60 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-600",
								children: t("admin:monitoring.apiErrorRateTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums",
								children: [
									health.apiMetrics.errorRatePercent !== null ? `${health.apiMetrics.errorRatePercent}%` : "0%",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-normal text-slate-500",
										children: [
											"(",
											health.apiMetrics.serverErrorCount,
											"/",
											health.apiMetrics.totalRequests,
											")"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: health.coldStart.isRecentColdStart ? t("admin:monitoring.recentColdStart") : t("admin:monitoring.workerWarm")
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-slate-200 p-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-800",
							children: t("admin:monitoring.workerLifecycleNote")
						}),
						" ",
						health.coldStart.note,
						" ",
						t("admin:monitoring.startedAtLabel"),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono",
							children: formatIstDate(health.coldStart.processStartedAt, true)
						}),
						"."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-slate-200 p-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-800",
							children: t("admin:monitoring.indexFoundationTitle")
						}),
						" ",
						health.foundation.failed ? t("admin:monitoring.failedReason", { reason: health.foundation.failureReason ?? t("admin:monitoring.unknownError") }) : health.foundation.indexIssuesCount > 0 ? t("admin:monitoring.indexWarningsCount", { count: health.foundation.indexIssuesCount }) : t("admin:monitoring.indexVerifiedOk")
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-2.5 flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
						className: "h-4 w-4 text-slate-600",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "text-sm font-semibold text-slate-900",
						children: t("admin:monitoring.recentErrorsTitle")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-mono text-xs text-slate-500",
					children: t("admin:monitoring.recordedCount", { count: health.recentErrors.length })
				})]
			}), health.recentErrors.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs text-emerald-900",
				children: t("admin:monitoring.no5xxRecorded")
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto rounded-xl border border-slate-200",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "border-b border-slate-200 bg-slate-50 text-slate-600",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2 font-semibold",
								children: t("admin:monitoring.colTimeIst")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2 font-semibold",
								children: t("admin:monitoring.colRoute")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2 font-semibold",
								children: t("admin:monitoring.colCode")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-2 font-semibold",
								children: t("admin:monitoring.colSanitizedDetail")
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100",
						children: health.recentErrors.map((err) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-2 whitespace-nowrap font-mono text-slate-600",
								children: formatIstDate(err.timestamp, true)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "px-3 py-2 whitespace-nowrap font-mono text-slate-800",
								children: [
									err.method,
									" ",
									err.path
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "px-3 py-2 whitespace-nowrap font-mono text-red-700",
								children: [
									err.statusCode,
									" · ",
									err.code
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-2 text-slate-700",
								children: err.message
							})
						] }, err.id))
					})]
				})
			})] })
		]
	});
}
// src/features/admin/AdminDashboardPage.tsx
function AdminDashboardPage() {
	const { t } = useTranslation(["admin", "common"]);
	const intlLocale = `${getCurrentLocale()}-u-nu-latn`;
	const queryClient = useQueryClient();
	const currentMonth = getCurrentIstMonth();
	const currentYear = Number(currentMonth.slice(0, 4));
	const currentQuarter = Math.floor((Number(currentMonth.slice(5, 7)) - 1) / 3) + 1;
	const [period, setPeriod] = (0, import_react.useState)("MONTHLY");
	const [selectedMonth, setSelectedMonth] = (0, import_react.useState)(currentMonth);
	const [selectedQuarter, setSelectedQuarter] = (0, import_react.useState)(currentQuarter);
	const [selectedYear, setSelectedYear] = (0, import_react.useState)(currentYear);
	const [activeTab, setActiveTab] = (0, import_react.useState)("ALL");
	const [isRefreshingAll, setIsRefreshingAll] = (0, import_react.useState)(false);
	const [isRefreshingStorage, setIsRefreshingStorage] = (0, import_react.useState)(false);
	const queryParams = {
		period,
		...period === "MONTHLY" ? { month: selectedMonth } : {},
		...period === "QUARTERLY" ? {
			quarter: selectedQuarter,
			year: selectedYear
		} : {},
		...period === "ANNUAL" ? { year: selectedYear } : {}
	};
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["admin-analytics", queryParams],
		queryFn: () => adminApi.getAnalytics(queryParams)
	});
	async function handleForceRefreshAll() {
		setIsRefreshingAll(true);
		try {
			const fresh = await adminApi.getAnalytics({
				...queryParams,
				refresh: true,
				storageRefresh: true
			});
			queryClient.setQueryData(["admin-analytics", queryParams], fresh);
		} finally {
			setIsRefreshingAll(false);
		}
	}
	async function handleForceRefreshStorage() {
		setIsRefreshingStorage(true);
		try {
			const storage = await adminApi.getStorageStats(true);
			if (data) queryClient.setQueryData(["admin-analytics", queryParams], {
				...data,
				storage,
				cache: {
					...data.cache,
					storageCached: storage.cache.cached,
					storageCachedAt: storage.cache.cachedAt,
					storageExpiresAt: storage.cache.expiresAt
				}
			});
		} finally {
			setIsRefreshingStorage(false);
		}
	}
	const yearOptions = Array.from({ length: 5 }, (_, idx) => currentYear - 2 + idx);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("admin:dashboard.title"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-6 rounded-2xl border border-slate-200 bg-white p-4 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-slate-900",
						children: t("admin:dashboard.commandCenter")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-600",
						children: data ? t("admin:dashboard.generatedAt", {
							range: data.range.label,
							time: formatIstDate(data.generatedAt, true)
						}) : t("admin:dashboard.defaultSubtitle")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleForceRefreshAll,
							disabled: isLoading || isRefreshingAll,
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
								className: `h-3.5 w-3.5 ${isRefreshingAll ? "animate-spin" : ""}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isRefreshingAll ? t("admin:dashboard.refreshing") : t("admin:dashboard.refreshAll") })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/admin/shops?create=1",
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:dashboard.onboardMilkShop") })]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								role: "group",
								"aria-label": t("admin:dashboard.periodFilterAria"),
								className: "inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1",
								children: [
									"MONTHLY",
									"QUARTERLY",
									"ANNUAL"
								].map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setPeriod(p),
									className: `min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${period === p ? "bg-teal-700 text-white" : "text-slate-700 hover:text-slate-900"}`,
									children: p === "MONTHLY" ? t("admin:dashboard.periodMonthly") : p === "QUARTERLY" ? t("admin:dashboard.periodQuarterly") : t("admin:dashboard.periodAnnual")
								}, p))
							}),
							period === "MONTHLY" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "month",
								"aria-label": t("admin:dashboard.selectMonthAria"),
								value: selectedMonth,
								onChange: (e) => {
									if (e.target.value) setSelectedMonth(e.target.value);
								},
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							}),
							period === "QUARTERLY" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": t("admin:dashboard.selectQuarterAria"),
									value: selectedQuarter,
									onChange: (e) => setSelectedQuarter(Number(e.target.value)),
									className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: 1,
											children: t("admin:dashboard.quarters.q1")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: 2,
											children: t("admin:dashboard.quarters.q2")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: 3,
											children: t("admin:dashboard.quarters.q3")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: 4,
											children: t("admin:dashboard.quarters.q4")
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": t("admin:dashboard.selectYearAria"),
									value: selectedYear,
									onChange: (e) => setSelectedYear(Number(e.target.value)),
									className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none",
									children: yearOptions.map((y) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: y,
										children: y
									}, y))
								})]
							}),
							period === "ANNUAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								"aria-label": t("admin:dashboard.selectYearAria"),
								value: selectedYear,
								onChange: (e) => setSelectedYear(Number(e.target.value)),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none",
								children: yearOptions.map((y) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: y,
									children: y
								}, y))
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "tablist",
						"aria-label": t("admin:dashboard.tabsAria"),
						className: "flex flex-wrap gap-1.5",
						children: [
							{
								id: "ALL",
								label: t("admin:dashboard.tabs.ALL")
							},
							{
								id: "BUSINESS",
								label: t("admin:dashboard.tabs.BUSINESS")
							},
							{
								id: "STORAGE",
								label: t("admin:dashboard.tabs.STORAGE")
							},
							{
								id: "HEALTH",
								label: t("admin:dashboard.tabs.HEALTH")
							}
						].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": activeTab === tab.id,
							onClick: () => setActiveTab(tab.id),
							className: `min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${activeTab === tab.id ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
							children: tab.label
						}, tab.id))
					})]
				})]
			}),
			isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("admin:dashboard.loadingLabel") }),
			isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3",
				role: "alert",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error instanceof Error ? error.message : t("admin:dashboard.loadError") })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => void refetch(),
					className: "min-h-[44px] rounded-xl border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
					children: t("common:actions.retry")
				})]
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					data.alerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": t("admin:dashboard.operationalAlertsTitle", { count: data.alerts.length }),
						className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("admin:dashboard.operationalAlertsTitle", { count: data.alerts.length })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-slate-500",
								children: t("admin:dashboard.liveThresholdChecks")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-2.5 md:grid-cols-2",
							children: data.alerts.map((alert) => {
								const tone = alert.severity === "CRITICAL" ? "border-red-200 bg-red-50/70 text-red-950" : alert.severity === "WARNING" ? "border-amber-200 bg-amber-50/70 text-amber-950" : "border-sky-200 bg-sky-50/60 text-sky-950";
								const Icon = alert.severity === "CRITICAL" ? CircleAlert : alert.severity === "WARNING" ? TriangleAlert : Info;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-xl border p-3.5 flex items-start justify-between gap-3 ${tone}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
											className: "h-4 w-4 shrink-0 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-semibold",
													children: alert.title
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs opacity-90",
													children: alert.description
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-[11px] font-semibold",
													children: alert.metricText
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: alert.actionPath,
										className: "shrink-0 text-xs font-semibold underline hover:no-underline whitespace-nowrap",
										children: alert.actionLabel
									})]
								}, alert.id);
							})
						})]
					}),
					(activeTab === "ALL" || activeTab === "BUSINESS") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": t("admin:dashboard.tabs.BUSINESS"),
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-slate-500",
												children: t("admin:dashboard.metrics.totalShops")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums",
												children: data.business.totalShops
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("admin:dashboard.metrics.newInPeriod", { count: data.business.newlyRegisteredInPeriod })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-slate-500",
												children: t("admin:dashboard.metrics.activeShops")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums",
												children: data.business.activeShops
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("admin:dashboard.metrics.suspendedAndInactive", {
													suspended: data.business.suspendedShops,
													inactive: data.business.inactiveShops
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-slate-500",
												children: t("admin:dashboard.metrics.trialShops")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 font-mono text-2xl font-bold text-sky-700 tabular-nums",
												children: data.business.trialSubscriptions
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("admin:dashboard.metrics.conversionRate", { rate: data.business.trialToPaidConversion.conversionRatePercent !== null ? `${data.business.trialToPaidConversion.conversionRatePercent}%` : "—" })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-slate-500",
												children: t("admin:dashboard.metrics.paidSubscriptions")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 font-mono text-2xl font-bold text-teal-700 tabular-nums",
												children: data.business.paidSubscriptions
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("admin:dashboard.metrics.graceAndExpired", {
													grace: data.business.gracePeriodSubscriptions,
													expired: data.business.expiredSubscriptions
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-slate-500",
												children: t("admin:dashboard.metrics.activeCustomers")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums",
												children: data.business.totalActiveCustomers.toLocaleString(intlLocale)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("admin:dashboard.metrics.pausedCustomers", { count: data.business.totalPausedCustomers.toLocaleString(intlLocale) })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-slate-500",
												children: t("admin:dashboard.metrics.deliveryStaff")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums",
												children: data.business.totalActiveEmployees.toLocaleString(intlLocale)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("admin:dashboard.metrics.renewals14d", { count: data.business.expiringIn14DaysCount })
											})
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("admin:dashboard.revenue.sectionTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: data.revenue.separationNote
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-emerald-200 bg-emerald-50/50 p-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-emerald-900",
													children: t("admin:dashboard.revenue.verifiedPeriod")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1.5 font-mono text-xl font-bold text-emerald-950 tabular-nums",
													children: formatPaiseToInr(data.revenue.verifiedRevenueInPeriodPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 text-xs text-emerald-800 tabular-nums",
													children: [
														t("admin:dashboard.revenue.verifiedPeriodNote", { count: data.revenue.verifiedPaymentCountInPeriod }),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-semibold",
															children: formatPaiseToInr(data.revenue.verifiedRevenueTotalPaise)
														})
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-white p-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-slate-600",
													children: t("admin:dashboard.revenue.verifiedThisMonth")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(data.revenue.verifiedRevenueThisMonthPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs text-slate-500 tabular-nums",
													children: t("admin:dashboard.revenue.totalVerifiedPayments", { count: data.revenue.verifiedPaymentCountTotal })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: "/admin/subscriptions",
											className: "rounded-xl border border-amber-200 bg-amber-50/60 p-4 hover:bg-amber-50 transition-colors",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-amber-900",
													children: t("admin:dashboard.revenue.pendingUtrTitle")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1.5 font-mono text-xl font-bold text-amber-950 tabular-nums",
													children: formatPaiseToInr(data.revenue.pendingVerificationAmountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs text-amber-800",
													children: t("admin:dashboard.revenue.awaitingApproval", { count: data.revenue.pendingVerificationCount })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-sky-200 bg-sky-50/60 p-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-sky-900",
													children: t("admin:dashboard.revenue.projectedMrrArrTitle")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-1.5 font-mono text-xl font-bold text-sky-950 tabular-nums",
													children: [formatPaiseToInr(data.revenue.projectedActiveMrrPaise), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-normal text-sky-800",
														children: [" ", t("admin:dashboard.revenue.perMonth")]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 text-xs text-sky-800 tabular-nums",
													children: [
														t("admin:dashboard.revenue.estArr"),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-semibold",
															children: formatPaiseToInr(data.revenue.projectedArrPaise)
														})
													]
												})
											]
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminAnalyticsCharts, { analytics: data }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-6 lg:grid-cols-12",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-7",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-3 flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-base font-semibold text-slate-900",
										children: t("admin:dashboard.renewals.title")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/admin/subscriptions",
										className: "inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:dashboard.renewals.viewAll") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										})]
									})]
								}), data.upcomingRenewals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
									title: t("admin:dashboard.renewals.emptyTitle"),
									description: t("admin:dashboard.renewals.emptyDescription")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-hidden rounded-2xl border border-slate-200 bg-white",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "overflow-x-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "w-full text-left text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
												className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-4 py-3",
														children: t("admin:dashboard.renewals.colShop")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-4 py-3",
														children: t("admin:dashboard.renewals.colPlan")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-4 py-3",
														children: t("admin:dashboard.renewals.colStatus")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-4 py-3 text-right",
														children: t("admin:dashboard.renewals.colDueDate")
													})
												] })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												className: "divide-y divide-slate-100",
												children: data.upcomingRenewals.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
													className: "hover:bg-slate-50 transition-colors",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-4 py-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
																to: `/admin/shops/${item.shopId}`,
																className: "font-medium text-slate-900 hover:text-teal-700",
																children: item.shopName
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "text-xs text-slate-500 font-mono tabular-nums",
																children: [
																	item.shopCode,
																	" · ",
																	item.ownerName
																]
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3 text-slate-700",
															children: item.planName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: item.effectiveStatus })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: formatIstDate(item.activeEndDate) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "text-slate-500",
																children: t("admin:dashboard.renewals.daysLeft", { days: item.daysRemaining })
															})]
														})
													]
												}, item.shopId))
											})]
										})
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "lg:col-span-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-3 flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-base font-semibold text-slate-900",
										children: t("admin:dashboard.plansPanel.title")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/admin/plans",
										className: "inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:dashboard.plansPanel.configure") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white",
									children: data.plans.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-4 p-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "font-semibold text-slate-900",
													children: plan.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs text-slate-500",
													children: plan.isActive ? t("admin:dashboard.plansPanel.activeLabel") : t("admin:dashboard.plansPanel.disabledLabel")
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-xs text-slate-600 tabular-nums",
												children: t("admin:dashboard.plansPanel.limitsLine", {
													customers: plan.maxCustomers.toLocaleString(intlLocale),
													employees: plan.maxEmployees
												})
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-right shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-base font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(plan.monthlyPricePaise)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500 tabular-nums",
												children: t("admin:dashboard.plansPanel.shopsCount", { count: plan.subscriberCount ?? 0 })
											})]
										})]
									}, plan._id))
								})]
							})]
						})
					] }),
					(activeTab === "ALL" || activeTab === "STORAGE") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StorageMonitoringPanel, {
						storage: data.storage,
						isRefreshing: isRefreshingStorage,
						onRefreshStorage: handleForceRefreshStorage
					}),
					(activeTab === "ALL" || activeTab === "HEALTH") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HealthMonitoringPanel, { health: data.health })
				]
			})
		]
	});
}
export { AdminDashboardPage };
