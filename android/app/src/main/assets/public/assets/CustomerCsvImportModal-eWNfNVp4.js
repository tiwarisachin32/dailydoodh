import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Rt as CircleCheck, Tt as Download, cn as require_react, f as TriangleAlert, l as Upload, t as X, yt as FileSpreadsheet } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as customerApi } from "./customerApi-DgiFjAg7.js";
// src/features/shop/CustomerCsvImportModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var MAX_CLIENT_CSV_BYTES = 2097152;
function CustomerCsvImportModal({ onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const [fileName, setFileName] = (0, import_react.useState)("");
	const [csvContent, setCsvContent] = (0, import_react.useState)("");
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [allowSharedRows, setAllowSharedRows] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [idempotencyKey, setIdempotencyKey] = (0, import_react.useState)(() => crypto.randomUUID());
	const [commitResult, setCommitResult] = (0, import_react.useState)(null);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const previewMutation = useMutation({
		mutationFn: (rawCsv) => customerApi.previewCsvImport(rawCsv),
		onSuccess: (data) => {
			setPreview(data);
			setAllowSharedRows(/* @__PURE__ */ new Set());
			setIdempotencyKey(crypto.randomUUID());
			setErrorMsg(null);
		},
		onError: (err) => {
			setPreview(null);
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:customers.csvImport.errors.previewFailed"));
		}
	});
	const commitMutation = useMutation({
		mutationFn: () => customerApi.commitCsvImport({
			csvContent,
			idempotencyKey,
			allowSharedMobileRows: Array.from(allowSharedRows)
		}),
		onSuccess: async (res) => {
			setCommitResult(res);
			setErrorMsg(null);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] })
			]);
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:customers.csvImport.errors.commitFailed"));
		}
	});
	const handleFileChange = async (e) => {
		setErrorMsg(null);
		setCommitResult(null);
		const file = e.target.files?.[0];
		if (!file) return;
		if (file.size > MAX_CLIENT_CSV_BYTES) {
			setErrorMsg(t("shop:customers.csvImport.errors.fileTooLarge"));
			return;
		}
		if (!file.name.toLowerCase().endsWith(".csv") && file.type && !file.type.includes("csv") && !file.type.includes("text/plain")) {
			setErrorMsg(t("shop:customers.csvImport.errors.invalidFileType"));
			return;
		}
		try {
			const text = await file.text();
			setFileName(file.name);
			setCsvContent(text);
			previewMutation.mutate(text);
		} catch {
			setErrorMsg(t("shop:customers.csvImport.errors.readFailed"));
		}
	};
	const toggleSharedRow = (rowNumber) => {
		setAllowSharedRows((prev) => {
			const next = new Set(prev);
			if (next.has(rowNumber)) next.delete(rowNumber);
			else next.add(rowNumber);
			return next;
		});
	};
	const handleDownloadTemplate = async () => {
		try {
			await customerApi.downloadTemplate();
		} catch (err) {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:customers.csvImport.errors.templateFailed"));
		}
	};
	const rowsToImportCount = preview ? preview.validRows + allowSharedRows.size : 0;
	const exceedsCapacity = preview ? rowsToImportCount > preview.availableCapacity : false;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "csv-import-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "h-5 w-5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "csv-import-title",
						className: "text-base font-semibold text-slate-900",
						children: t("shop:customers.csvImport.title")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:customers.csvImport.subtitle")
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-900",
								children: t("shop:customers.csvImport.step1Title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-slate-600",
								children: t("shop:customers.csvImport.step1Description")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void handleDownloadTemplate(),
								className: "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.csvImport.downloadTemplate") })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-900",
								children: t("shop:customers.csvImport.step2Title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-slate-600 truncate",
								children: fileName ? t("shop:customers.csvImport.selectedFile", { fileName }) : t("shop:customers.csvImport.selectPrompt")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-4 w-4" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: previewMutation.isPending ? t("shop:customers.csvImport.validating") : t("shop:customers.csvImport.selectFileButton") }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "file",
										accept: ".csv,text/csv",
										onChange: (e) => void handleFileChange(e),
										className: "sr-only"
									})
								]
							})]
						})]
					}),
					errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800",
						role: "alert",
						children: errorMsg
					}),
					preview && !commitResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:customers.csvImport.totalRows")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
											children: preview.totalRows
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-emerald-200 bg-emerald-50/50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-emerald-800",
											children: t("shop:customers.csvImport.valid")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
											children: preview.validRows
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-red-200 bg-red-50/50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-red-800",
											children: t("shop:customers.csvImport.invalid")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-red-700 tabular-nums",
											children: preview.invalidRows
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-amber-200 bg-amber-50/50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-amber-800",
											children: t("shop:customers.csvImport.possibleDupes")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums",
											children: preview.duplicateRowsInFile + preview.existingActiveMatches
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-600",
											children: t("shop:customers.csvImport.inactiveMatches")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-slate-800 tabular-nums",
											children: preview.inactiveCustomerMatches
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${exceedsCapacity ? "border-red-200 bg-red-50 text-red-900" : "border-sky-200 bg-sky-50 text-sky-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: t("shop:customers.csvImport.capacitySummary", {
										required: rowsToImportCount,
										available: preview.availableCapacity,
										limit: preview.customerLimit
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5",
									children: exceedsCapacity ? t("shop:customers.csvImport.capacityExceeded") : t("shop:customers.csvImport.capacityInfo")
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-64 overflow-auto rounded-xl border border-slate-200",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("shop:customers.csvImport.table.row")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("shop:customers.csvImport.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("shop:customers.csvImport.table.mobile")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("shop:customers.csvImport.table.result")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("shop:customers.csvImport.table.notes")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: preview.rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-mono text-slate-500",
												children: row.rowNumber
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-medium text-slate-900",
												children: row.customerName || "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-mono text-slate-700",
												children: row.mobile || "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2 font-semibold",
												children: [
													row.category === "VALID" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-emerald-700",
														children: t("shop:customers.csvImport.categories.VALID")
													}),
													row.category === "INVALID" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-red-700",
														children: t("shop:customers.csvImport.categories.INVALID")
													}),
													row.category === "DUPLICATE_IN_FILE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-amber-700",
														children: t("shop:customers.csvImport.categories.DUPLICATE_IN_FILE")
													}),
													row.category === "EXISTING_ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-amber-700",
														children: t("shop:customers.csvImport.categories.EXISTING_ACTIVE")
													}),
													row.category === "EXISTING_INACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-600",
														children: t("shop:customers.csvImport.categories.EXISTING_INACTIVE")
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2 text-slate-600 space-y-1",
												children: [
													row.errors.map((err, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-red-700",
														children: err
													}, idx)),
													row.warnings.map((warn, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-amber-800",
														children: warn
													}, idx)),
													row.category === "EXISTING_ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "inline-flex items-center gap-1.5 text-slate-800 font-medium cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: allowSharedRows.has(row.rowNumber),
															onChange: () => toggleSharedRow(row.rowNumber),
															className: "h-3.5 w-3.5 rounded border-slate-300 text-teal-700"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.csvImport.importSharedMobile") })]
													})
												]
											})
										] }, row.rowNumber))
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-end gap-2.5 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onClose,
									className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
									children: t("common:actions.cancel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: commitMutation.isPending || rowsToImportCount === 0 || exceedsCapacity,
									onClick: () => commitMutation.mutate(),
									className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
									children: commitMutation.isPending ? t("shop:customers.csvImport.importing") : t("shop:customers.csvImport.importButton", { count: rowsToImportCount })
								})]
							})
						]
					}),
					commitResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5 text-emerald-700 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-emerald-950",
										children: t("shop:customers.csvImport.completeTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-emerald-900",
										children: t("shop:customers.csvImport.completeStats", {
											imported: commitResult.importedCount,
											skipped: commitResult.skippedCount,
											failed: commitResult.failedCount
										})
									}),
									commitResult.importedCustomerCodes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1.5 font-mono text-xs text-emerald-800",
										children: [t("shop:customers.csvImport.codesPrefix", { codes: commitResult.importedCustomerCodes.slice(0, 10).join(", ") }), commitResult.importedCustomerCodes.length > 10 ? t("shop:customers.csvImport.codesMore", { count: commitResult.importedCustomerCodes.length - 10 }) : ""]
									})
								] })]
							}),
							(commitResult.skippedRows.length > 0 || commitResult.failedRows.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-3 text-xs space-y-1.5",
								children: [commitResult.skippedRows.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-amber-800",
									children: t("shop:customers.csvImport.rowSkipped", {
										row: s.rowNumber,
										reason: s.reason
									})
								}, `skip-${s.rowNumber}`)), commitResult.failedRows.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-red-700",
									children: t("shop:customers.csvImport.rowFailed", {
										row: f.rowNumber,
										reason: f.reason
									})
								}, `fail-${f.rowNumber}`))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onClose,
									className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
									children: t("common:actions.done")
								})
							})
						]
					})
				]
			})]
		})
	});
}
export { CustomerCsvImportModal as t };
