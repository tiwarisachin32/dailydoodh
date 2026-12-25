import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { D as Share2, L as QrCode, M as RotateCcw, Ot as Copy, R as Printer, Rt as CircleCheck, T as ShieldAlert, Tt as Download, Wt as Check, Z as MessageCircle, cn as require_react, dt as ImagePlus, l as Upload, m as Trash2, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, T as isNativeCapacitorPlatform, _ as ApiClientError, t as DailyDoodhLogo } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { i as shareAuthenticatedDocument, r as saveAuthenticatedDocument } from "./index-DG8cb_cc.js";
// src/features/shop/SampleInvoicePreviewCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getReadableOnColor(hex) {
	const clean = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.replace("#", "") : "00897B";
	const r = parseInt(clean.slice(0, 2), 16) / 255;
	const g = parseInt(clean.slice(2, 4), 16) / 255;
	const b = parseInt(clean.slice(4, 6), 16) / 255;
	const toLinear = (c) => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
	return .2126 * toLinear(r) + .7152 * toLinear(g) + .0722 * toLinear(b) > .42 ? "#0F172A" : "#FFFFFF";
}
function formatPreviewMobile(mobile) {
	const digits = mobile.replace(/\D/g, "");
	if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
	return mobile;
}
function SampleInvoicePreviewCard(props) {
	const { t } = useTranslation("shop");
	const primary = /^#[0-9A-Fa-f]{6}$/.test(props.primaryColor) ? props.primaryColor : "#00897B";
	const accent = /^#[0-9A-Fa-f]{6}$/.test(props.accentColor) ? props.accentColor : "#0F172A";
	const onPrimary = getReadableOnColor(primary);
	const normalizedMob = props.contactMobile.replace(/\D/g, "");
	const normalizedWa = props.whatsappNumber.replace(/\D/g, "");
	const contactItems = [props.contactMobile.trim() ? `Mob: ${formatPreviewMobile(props.contactMobile.trim())}` : null, props.whatsappNumber.trim() && normalizedWa !== normalizedMob ? `WA: ${formatPreviewMobile(props.whatsappNumber.trim())}` : null].filter(Boolean);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-sm font-semibold text-slate-900",
				children: t("settings.preview.title")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-500",
				children: t("settings.preview.subtitle")
			})] }), props.hasUnsavedChanges && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5",
				children: t("settings.preview.unsavedBadge")
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs text-[11px] leading-snug",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-1.5 w-full",
				style: { backgroundColor: primary }
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 sm:p-5 space-y-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2.5 min-w-0",
							children: [props.showLogo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "shrink-0",
								children: props.logoPreviewSrc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: props.logoPreviewSrc,
									alt: t("settings.preview.logoPreviewAlt", { name: props.displayName || t("settings.preview.defaultShopName") }),
									className: "h-11 w-11 rounded-lg object-contain border border-slate-200 bg-white"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-11 w-11 rounded-lg flex items-center justify-center font-bold text-sm",
									style: {
										backgroundColor: primary,
										color: onPrimary
									},
									children: props.initials || "DD"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-bold truncate",
										style: { color: accent },
										children: props.displayName.trim() || "Your Dairy Shop"
									}),
									props.tagline.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[11px] font-semibold",
										style: { color: primary },
										children: props.tagline.trim()
									}),
									props.businessAddress.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[10px] text-slate-600 line-clamp-2",
										children: props.businessAddress.trim()
									}),
									contactItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[10px] text-slate-500",
										children: contactItems.join(" · ")
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right shrink-0 space-y-0.5",
							children: [
								props.showPoweredByDailyDoodh && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center justify-end gap-1.5 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
										variant: "icon",
										size: "xs",
										alt: "DailyDoodh"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-left leading-none",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-[10.5px] font-bold tracking-tight text-[#193E52]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#347EAA]",
												children: "daily"
											}), "doodh"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[7.5px] font-medium text-[#347EAA]",
											children: "Fresh Milk to Your Doorstep"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[9.5px] font-bold tracking-wide",
									style: { color: primary },
									children: "MONTHLY MILK INVOICE"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-bold font-mono",
									style: { color: accent },
									children: "INV-2026-0042"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[9.5px] text-slate-500",
									children: "Nov 2026 · Status: UNPAID"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border-t border-slate-100" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `grid gap-2.5 ${props.showDeliverySummary ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[9px] font-bold tracking-wider",
									style: { color: primary },
									children: "BILLED TO"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-xs",
									style: { color: accent },
									children: "Anita Sharma"
								}),
								props.showCustomerMobileAndAddress ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] text-slate-600",
									children: "Code: CUST-0014 · Mob: +91 98111 22233"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] text-slate-500",
									children: "B-204 Serenity Flats, Ahmedabad"
								})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] text-slate-600",
									children: "Customer Code: CUST-0014 · 01 Nov – 30 Nov 2026"
								})
							]
						}), props.showDeliverySummary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[9px] font-bold tracking-wider",
									style: { color: primary },
									children: "BILLING & DELIVERY SUMMARY"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-[10px] text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delivered Days" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										style: { color: accent },
										children: "30 days"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-[10px] text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delivery Visits" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										style: { color: accent },
										children: "30 visits"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-[10px] text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Billing Period" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										style: { color: accent },
										children: "01–30 Nov 2026"
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "overflow-hidden rounded-lg border border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-[1fr_auto_auto_auto] gap-2 px-2.5 py-1.5 text-[10px] font-bold",
							style: {
								backgroundColor: primary,
								color: onPrimary
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Product" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-right",
									children: "Qty"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-right",
									children: "Rate"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-right",
									children: "Amount"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "divide-y divide-slate-100 bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-[1fr_auto_auto_auto] gap-2 px-2.5 py-1.5 text-[10.5px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-800",
										children: "A2 Gir Cow Milk"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right text-slate-600 font-mono",
										children: "30 L"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right text-slate-600 font-mono",
										children: "₹80/L"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right font-semibold font-mono",
										style: { color: accent },
										children: "₹2,400"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-[1fr_auto_auto_auto] gap-2 px-2.5 py-1.5 text-[10.5px] bg-slate-50/50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-800",
										children: "Fresh Curd"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right text-slate-600 font-mono",
										children: "2 kg"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right text-slate-600 font-mono",
										children: "₹100/kg"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right font-semibold font-mono",
										style: { color: accent },
										children: "₹200"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 text-[10px]",
							children: [
								props.enableUpiQr && props.showUpiQrOnInvoices && props.upiQrDataUrl && props.upiId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-2 flex items-start gap-2",
									style: {
										borderColor: `${primary}55`,
										backgroundColor: `${primary}0D`
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: props.upiQrDataUrl,
										alt: t("settings.preview.upiQrAlt"),
										className: "h-12 w-12 shrink-0 rounded border border-slate-200 bg-white p-0.5 object-contain"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 space-y-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-bold text-[9px] tracking-wide",
												style: { color: primary },
												children: "SCAN & PAY · CURRENT SHOP UPI"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-semibold text-[9.5px] text-slate-900 truncate",
												children: props.upiDisplayName || props.displayName || "Shop"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-mono text-[9.5px] text-slate-700 break-all",
												children: props.upiId
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[8.5px] text-slate-500",
												children: "Enter payable amount manually"
											})
										]
									})]
								}) : props.showPaymentInstructionsOnInvoice && (props.upiId || props.bankPaymentInstructions) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-bold text-[9.5px]",
										style: { color: primary },
										children: "PAYMENT INSTRUCTIONS"
									}),
									props.upiId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-slate-700",
										children: ["UPI: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono",
											children: props.upiId
										})]
									}),
									props.bankPaymentInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-slate-600 line-clamp-2",
										children: props.bankPaymentInstructions
									})
								] }),
								props.termsAndConditions.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-[9.5px]",
									style: { color: primary },
									children: "TERMS & CONDITIONS"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-600 whitespace-pre-line",
									children: props.termsAndConditions.trim()
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-semibold",
									style: { color: primary },
									children: [
										"Thank you for choosing",
										" ",
										props.displayName.trim() || "our dairy",
										"!"
									]
								}), props.invoiceFooterNote.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-500 whitespace-pre-line mt-0.5",
									children: props.invoiceFooterNote.trim()
								})] })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-slate-200 bg-slate-50/80 overflow-hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-0.5 w-full",
								style: { backgroundColor: primary }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5 space-y-1 text-[10px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Original Invoice Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold font-mono",
											style: { color: accent },
											children: "₹2,600"
										})]
									}),
									props.showPreviousBalanceOnInvoice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Previous Dues (at Issue)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono",
											children: "₹400"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "border-t border-slate-200 pt-1 flex justify-between font-bold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											style: { color: primary },
											children: props.showPreviousBalanceOnInvoice ? "Total Payable at Issue" : "Net Payable at Issue"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono",
											style: { color: primary },
											children: props.showPreviousBalanceOnInvoice ? "₹3,000" : "₹2,600"
										})]
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2 border-t border-slate-100 flex items-center justify-between text-[9.5px] text-slate-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Thank you for your business!", props.showPoweredByDailyDoodh ? " · Powered by DailyDoodh — Fresh Milk to Your Doorstep" : ""] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold",
							children: "Page 1 of 1"
						})]
					})
				]
			})]
		})]
	});
}
// src/features/shop/UpiPaymentQrSection.tsx
var CLIENT_UPI_RE = /^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]@[a-z0-9][a-z0-9.-]{0,62}[a-z0-9]$/;
function isValidClientUpiFormat(raw) {
	const normalized = raw.trim().toLowerCase();
	if (!normalized || normalized.length < 5 || normalized.length > 100) return false;
	const parts = normalized.split("@");
	if (parts.length !== 2) return false;
	const [handle, psp] = parts;
	if (!handle || !psp) return false;
	if (handle.includes("..") || psp.includes("..")) return false;
	if (!/[a-z]/.test(psp)) return false;
	return CLIENT_UPI_RE.test(normalized);
}
function hasUnsafeTextChars(value) {
	return value.includes("<") || value.includes(">") || /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i.test(value);
}
function toUpiFormState(s) {
	return {
		enableUpiQr: Boolean(s.enableUpiQr),
		upiId: s.upiId ?? "",
		upiDisplayName: s.upiDisplayName ?? "",
		showUpiQrOnInvoices: s.showUpiQrOnInvoices !== false,
		bankPaymentInstructions: s.bankPaymentInstructions ?? ""
	};
}
function UpiPaymentQrSection({ settings, isReadOnly }) {
	const { t } = useTranslation([
		"shop",
		"common",
		"pwa"
	]);
	const isNative = isNativeCapacitorPlatform();
	const queryClient = useQueryClient();
	const [form, setForm] = (0, import_react.useState)(() => toUpiFormState(settings));
	const [savedSnapshot, setSavedSnapshot] = (0, import_react.useState)(() => toUpiFormState(settings));
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [isDownloading, setIsDownloading] = (0, import_react.useState)(false);
	const [isSharingQr, setIsSharingQr] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const next = toUpiFormState(settings);
		setForm(next);
		setSavedSnapshot(next);
	}, [
		settings.enableUpiQr,
		settings.upiId,
		settings.upiDisplayName,
		settings.showUpiQrOnInvoices,
		settings.bankPaymentInstructions
	]);
	(0, import_react.useEffect)(() => {
		const handleAfterPrint = () => {
			document.body.classList.remove("print-upi-qr-mode");
		};
		window.addEventListener("afterprint", handleAfterPrint);
		return () => {
			window.removeEventListener("afterprint", handleAfterPrint);
			document.body.classList.remove("print-upi-qr-mode");
		};
	}, []);
	const saveMutation = useMutation({
		mutationFn: () => shopApi.updateDocumentSettings({
			enableUpiQr: form.enableUpiQr,
			upiId: form.upiId.trim().toLowerCase() || null,
			upiDisplayName: form.upiDisplayName.trim() || null,
			showUpiQrOnInvoices: form.showUpiQrOnInvoices,
			bankPaymentInstructions: form.bankPaymentInstructions.trim() || null
		}),
		onSuccess: async (updated) => {
			const next = toUpiFormState(updated);
			setForm(next);
			setSavedSnapshot(next);
			queryClient.setQueryData(["shop-document-settings"], updated);
			setFeedback({
				type: "success",
				message: updated.enableUpiQr ? t("shop:settings.upiQr.savedEnabled") : t("shop:settings.upiQr.savedDisabled")
			});
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["shop-profile"] }), queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })]);
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.upiQr.saveError")
			});
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		if (isReadOnly) return;
		setFeedback(null);
		const trimmedUpiId = form.upiId.trim().toLowerCase();
		if (form.enableUpiQr && !trimmedUpiId) {
			setFeedback({
				type: "error",
				message: t("shop:settings.upiQr.missingUpiIdError")
			});
			return;
		}
		if (trimmedUpiId && !isValidClientUpiFormat(trimmedUpiId)) {
			setFeedback({
				type: "error",
				message: t("shop:settings.upiQr.invalidUpiFormatError")
			});
			return;
		}
		if (hasUnsafeTextChars(form.upiDisplayName) || hasUnsafeTextChars(form.bankPaymentInstructions)) {
			setFeedback({
				type: "error",
				message: t("shop:settings.upiQr.unsafeTextError")
			});
			return;
		}
		saveMutation.mutate();
	};
	const handleDownloadPng = async () => {
		setFeedback(null);
		setIsDownloading(true);
		try {
			const { blob, filename } = await shopApi.downloadUpiQrPng();
			const res = await saveAuthenticatedDocument({
				blob,
				filename,
				kind: "png",
				title: settings.effectiveUpiPayeeName || "UPI QR"
			});
			if (res.status === "saved" && isNative) setFeedback({
				type: "success",
				message: t("pwa:nativeDocs.savedTo", {
					location: res.locationLabel,
					defaultValue: "Saved to {{location}}"
				})
			});
			else if (res.status === "fallback_shared") setFeedback({
				type: "success",
				message: t("pwa:nativeDocs.sharedFallback", { defaultValue: "Opened device options to save or view this document." })
			});
			else if (res.status === "failed" && res.reason !== "CANCELLED") setFeedback({
				type: "error",
				message: res.reason
			});
		} catch (err) {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.upiQr.downloadError")
			});
		} finally {
			setIsDownloading(false);
		}
	};
	const handleShareQrPng = async () => {
		setFeedback(null);
		setIsSharingQr(true);
		try {
			const { blob, filename } = await shopApi.downloadUpiQrPng();
			const res = await shareAuthenticatedDocument({
				blob,
				filename,
				kind: "png",
				title: settings.effectiveUpiPayeeName || "Shop UPI QR"
			});
			if (res.status === "unsupported") setFeedback({
				type: "error",
				message: t("pwa:nativeDocs.noViewerOrShare", { defaultValue: "Sharing is not available on this device. Try saving the QR image instead." })
			});
			else if (res.status === "failed") setFeedback({
				type: "error",
				message: res.reason
			});
		} catch (err) {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.upiQr.downloadError")
			});
		} finally {
			setIsSharingQr(false);
		}
	};
	const handleCopyUpiId = async () => {
		const value = settings.upiId ?? form.upiId.trim().toLowerCase();
		if (!value) return;
		try {
			await navigator.clipboard.writeText(value);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2e3);
		} catch {
			setFeedback({
				type: "error",
				message: t("shop:settings.upiQr.clipboardError")
			});
		}
	};
	const handlePrintQr = () => {
		if (!settings.enableUpiQr || !settings.upiQrDataUrl) return;
		document.body.classList.add("print-upi-qr-mode");
		window.print();
	};
	const hasUnsavedChanges = form.enableUpiQr !== savedSnapshot.enableUpiQr || form.upiId.trim().toLowerCase() !== savedSnapshot.upiId.trim().toLowerCase() || form.upiDisplayName.trim() !== savedSnapshot.upiDisplayName.trim() || form.showUpiQrOnInvoices !== savedSnapshot.showUpiQrOnInvoices || form.bankPaymentInstructions.trim() !== savedSnapshot.bankPaymentInstructions.trim();
	const canUseVerifiedQr = Boolean(settings.enableUpiQr && settings.isUpiConfigValid && settings.upiQrDataUrl);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-labelledby": "upi-payment-qr-heading",
		className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-9 w-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-800 shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "upi-payment-qr-heading",
						className: "text-base font-semibold text-slate-900",
						children: t("shop:settings.upiQr.heading")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:settings.upiQr.subtitle")
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${canUseVerifiedQr ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-600"}`,
					children: canUseVerifiedQr ? t("shop:settings.upiQr.activeBadge") : t("shop:settings.upiQr.inactiveBadge")
				})]
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: `rounded-xl border p-3.5 text-sm flex items-start gap-2 ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
				children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.message })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 flex items-start gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
					className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: settings.upiOwnershipDisclaimer })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-6 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex min-h-[36px] items-center justify-between gap-3 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm font-medium text-slate-900",
									children: t("shop:settings.upiQr.enableTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-slate-500",
									children: t("shop:settings.upiQr.enableSubtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									disabled: isReadOnly || saveMutation.isPending,
									checked: form.enableUpiQr,
									onChange: (e) => setForm((f) => ({
										...f,
										enableUpiQr: e.target.checked
									})),
									className: "h-4 w-4 accent-teal-700 shrink-0"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex min-h-[36px] items-center justify-between gap-3 cursor-pointer border-t border-slate-100 pt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm font-medium text-slate-900",
									children: t("shop:settings.upiQr.showOnInvoicesTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-slate-500",
									children: t("shop:settings.upiQr.showOnInvoicesSubtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									disabled: isReadOnly || saveMutation.isPending,
									checked: form.showUpiQrOnInvoices,
									onChange: (e) => setForm((f) => ({
										...f,
										showUpiQrOnInvoices: e.target.checked
									})),
									className: "h-4 w-4 accent-teal-700 shrink-0"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "upi-qr-id-input",
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("shop:settings.upiQr.shopUpiIdLabel")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "upi-qr-id-input",
									type: "text",
									maxLength: 100,
									disabled: isReadOnly || saveMutation.isPending,
									value: form.upiId,
									onChange: (e) => setForm((f) => ({
										...f,
										upiId: e.target.value
									})),
									placeholder: t("shop:settings.upiQr.shopUpiIdPlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono lowercase disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-[11px] text-slate-500",
									children: t("shop:settings.upiQr.upiFormatHint")
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "upi-qr-payee-input",
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("shop:settings.upiQr.payeeDisplayNameLabel")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "upi-qr-payee-input",
									type: "text",
									maxLength: 120,
									disabled: isReadOnly || saveMutation.isPending,
									value: form.upiDisplayName,
									onChange: (e) => setForm((f) => ({
										...f,
										upiDisplayName: e.target.value
									})),
									placeholder: settings.displayName || settings.shopName,
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-[11px] text-slate-500",
									children: t("shop:settings.upiQr.payeeDefaultsHint", { name: settings.displayName })
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "upi-qr-instructions-input",
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: t("shop:settings.upiQr.paymentInstructionsLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							id: "upi-qr-instructions-input",
							rows: 2,
							maxLength: 500,
							disabled: isReadOnly || saveMutation.isPending,
							value: form.bankPaymentInstructions,
							onChange: (e) => setForm((f) => ({
								...f,
								bankPaymentInstructions: e.target.value
							})),
							placeholder: t("shop:settings.upiQr.paymentInstructionsPlaceholder"),
							className: "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-slate-500",
								children: hasUnsavedChanges ? t("shop:settings.upiQr.unsavedHint") : t("shop:settings.upiQr.allSavedHint")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: saveMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
								children: saveMutation.isPending ? t("common:actions.saving") : t("shop:settings.upiQr.saveButton")
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "upi-qr-print-card rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 flex flex-col items-center text-center space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold tracking-wider uppercase text-teal-800",
							children: t("shop:settings.upiQr.cardBadge")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-sm font-bold text-slate-900",
							children: settings.effectiveUpiPayeeName
						})]
					}), canUseVerifiedQr && settings.upiQrDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: settings.upiQrDataUrl,
								alt: t("shop:settings.upiQr.qrAlt", { name: settings.effectiveUpiPayeeName }),
								className: "h-44 w-44 object-contain"
							})
						}),
						hasUnsavedChanges && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "no-qr-print rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900",
							children: t("shop:settings.upiQr.previewStaleNotice")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono font-semibold text-slate-800 break-all",
									children: settings.upiId
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-600",
									children: t("shop:settings.upiQr.enterManuallyHint")
								}),
								settings.bankPaymentInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] text-slate-500 max-w-xs",
									children: settings.bankPaymentInstructions
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "no-qr-print flex flex-wrap items-center justify-center gap-2 pt-1 w-full",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isDownloading,
									onClick: handleDownloadPng,
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDownloading ? t("common:actions.downloading") : t("shop:settings.upiQr.downloadPng") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isSharingQr,
									onClick: () => void handleShareQrPng(),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-700 bg-white px-3.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa:nativeDocs.shareQr", { defaultValue: "Share QR" }) })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleCopyUpiId,
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
									children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										className: "h-3.5 w-3.5 text-emerald-700",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copied ? t("shop:settings.upiQr.copiedUpiId") : t("shop:settings.upiQr.copyUpiId") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handlePrintQr,
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:settings.upiQr.printQr") })]
								})
							]
						})
					] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-8 px-4 space-y-2 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto h-14 w-14 rounded-2xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, {
									className: "h-7 w-7",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-700",
								children: t("shop:settings.upiQr.noQrTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500 max-w-[240px]",
								children: settings.upiValidationError ? settings.upiValidationError : t("shop:settings.upiQr.noQrFallbackHint")
							})
						]
					})]
				})]
			})
		]
	});
}
// src/features/shop/WhatsAppSettingsSection.tsx
var TEMPLATE_KEYS = [
	"monthlyInvoice",
	"paymentReceipt",
	"refundReceipt",
	"outstandingReminder",
	"advanceBalance",
	"accountStatement"
];
var FALLBACK_DEFAULT_TEMPLATES = {
	monthlyInvoice: [
		"Hello {{customerName}}, your monthly dairy bill {{invoiceNumber}} for {{billingMonth}} from {{shopName}} is ready.",
		"Bill Amount: {{invoiceAmount}}",
		"Current Outstanding Balance: {{currentOutstandingBalance}}",
		"Due Date: {{dueDate}}"
	].join("\n"),
	paymentReceipt: [
		"Hello {{customerName}}, thank you! {{shopName}} received your payment of {{paymentAmount}}.",
		"Current Outstanding Balance: {{currentOutstandingBalance}}",
		"Available Advance Balance: {{advanceBalance}}"
	].join("\n"),
	refundReceipt: [
		"Hello {{customerName}}, {{shopName}} has processed a refund of {{refundAmount}} to your account.",
		"Remaining Advance Balance: {{advanceBalance}}",
		"Current Net Balance: {{currentOutstandingBalance}}"
	].join("\n"),
	outstandingReminder: [
		"Hello {{customerName}}, friendly payment reminder from {{shopName}}.",
		"Current Outstanding Balance: {{currentOutstandingBalance}}",
		"Reference Bill: {{invoiceNumber}} ({{billingMonth}}) · Due Date: {{dueDate}}"
	].join("\n"),
	advanceBalance: [
		"Hello {{customerName}}, account update from {{shopName}}.",
		"Your current available advance balance is {{advanceBalance}}.",
		"Thank you for your continued support!"
	].join("\n"),
	accountStatement: [
		"Hello {{customerName}}, your customer account statement for {{statementPeriod}} from {{shopName}} is ready.",
		"Current Net Balance: {{currentOutstandingBalance}}",
		"Thank you for choosing {{shopName}}!"
	].join("\n")
};
var FALLBACK_PLACEHOLDERS = [
	"{{customerName}}",
	"{{shopName}}",
	"{{invoiceNumber}}",
	"{{billingMonth}}",
	"{{statementPeriod}}",
	"{{invoiceAmount}}",
	"{{currentOutstandingBalance}}",
	"{{paymentAmount}}",
	"{{refundAmount}}",
	"{{advanceBalance}}",
	"{{dueDate}}",
	"{{upiId}}"
];
function validateTemplateClient(template, allowedPlaceholders, t) {
	const trimmed = template.trim();
	if (trimmed.length > 1e3) return t("shop:settings.whatsapp.maxLengthError");
	if (trimmed.includes("<") || trimmed.includes(">") || /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i.test(trimmed)) return t("shop:settings.whatsapp.unsafeHtmlError");
	const strippedPairs = trimmed.replace(/\{\{[^{}]*\}\}/g, "");
	if (strippedPairs.includes("{{") || strippedPairs.includes("}}")) return t("shop:settings.whatsapp.unclosedBracesError", { token: "{{placeholder}}" });
	const unknown = (trimmed.match(/\{\{[^{}]*\}\}/g) ?? []).filter((m) => !allowedPlaceholders.has(m));
	if (unknown.length > 0) return t("shop:settings.whatsapp.unsupportedPlaceholdersError", { list: Array.from(new Set(unknown)).join(", ") });
	return null;
}
function toWhatsAppFormState(settings) {
	const wa = settings.whatsappSharing;
	return {
		includeUpiPaymentInstructions: wa?.includeUpiPaymentInstructions ?? true,
		templates: {
			monthlyInvoice: wa?.templates.monthlyInvoice ?? FALLBACK_DEFAULT_TEMPLATES.monthlyInvoice,
			paymentReceipt: wa?.templates.paymentReceipt ?? FALLBACK_DEFAULT_TEMPLATES.paymentReceipt,
			refundReceipt: wa?.templates.refundReceipt ?? FALLBACK_DEFAULT_TEMPLATES.refundReceipt,
			outstandingReminder: wa?.templates.outstandingReminder ?? FALLBACK_DEFAULT_TEMPLATES.outstandingReminder,
			advanceBalance: wa?.templates.advanceBalance ?? FALLBACK_DEFAULT_TEMPLATES.advanceBalance,
			accountStatement: wa?.templates.accountStatement ?? FALLBACK_DEFAULT_TEMPLATES.accountStatement
		}
	};
}
function WhatsAppSettingsSection({ settings, isReadOnly }) {
	const { t } = useTranslation("shop");
	const queryClient = useQueryClient();
	const [form, setForm] = (0, import_react.useState)(() => toWhatsAppFormState(settings));
	const [activeKey, setActiveKey] = (0, import_react.useState)("monthlyInvoice");
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const defaultTemplates = {
		...FALLBACK_DEFAULT_TEMPLATES,
		...settings.whatsappSharing?.defaultTemplates ?? {},
		accountStatement: settings.whatsappSharing?.defaultTemplates?.accountStatement ?? FALLBACK_DEFAULT_TEMPLATES.accountStatement
	};
	const supportedPlaceholders = settings.whatsappSharing?.supportedPlaceholders ?? FALLBACK_PLACEHOLDERS;
	(0, import_react.useEffect)(() => {
		setForm(toWhatsAppFormState(settings));
	}, [settings.whatsappSharing]);
	const saveMutation = useMutation({
		mutationFn: () => shopApi.updateDocumentSettings({
			whatsappIncludeUpiInstructions: form.includeUpiPaymentInstructions,
			whatsappTemplates: {
				monthlyInvoice: form.templates.monthlyInvoice.trim() || null,
				paymentReceipt: form.templates.paymentReceipt.trim() || null,
				refundReceipt: form.templates.refundReceipt.trim() || null,
				outstandingReminder: form.templates.outstandingReminder.trim() || null,
				advanceBalance: form.templates.advanceBalance.trim() || null,
				accountStatement: form.templates.accountStatement.trim() || null
			}
		}),
		onSuccess: (updated) => {
			setForm(toWhatsAppFormState(updated));
			queryClient.setQueryData(["shop-document-settings"], updated);
			setFeedback({
				type: "success",
				message: t("settings.whatsapp.saveSuccess")
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("settings.whatsapp.saveError")
			});
		}
	});
	const handleInsertPlaceholder = (token) => {
		if (isReadOnly) return;
		setForm((prev) => {
			const existing = prev.templates[activeKey];
			const separator = existing.length === 0 || existing.endsWith(" ") || existing.endsWith("\n") ? "" : " ";
			return {
				...prev,
				templates: {
					...prev.templates,
					[activeKey]: `${existing}${separator}${token}`
				}
			};
		});
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (isReadOnly) return;
		setFeedback(null);
		const allowedSet = new Set(supportedPlaceholders);
		for (const key of TEMPLATE_KEYS) {
			const err = validateTemplateClient(form.templates[key], allowedSet, t);
			if (err) {
				setFeedback({
					type: "error",
					message: `${t(`settings.whatsapp.templates.${key}.label`)}: ${err}`
				});
				return;
			}
		}
		saveMutation.mutate();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
							className: "h-4 w-4 text-emerald-700",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-slate-900",
							children: t("settings.whatsapp.heading")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("settings.whatsapp.subtitle")
					})]
				})
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: `rounded-xl border p-3.5 text-sm flex items-start gap-2 ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
				children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.message })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex min-h-[42px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-slate-900",
							children: t("settings.whatsapp.includeUpiTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: settings.upiId ? t("settings.whatsapp.includeUpiActiveHint", {
								upiId: settings.upiId,
								payee: settings.effectiveUpiPayeeName ?? ""
							}) : t("settings.whatsapp.includeUpiMissingHint")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							disabled: isReadOnly || saveMutation.isPending,
							checked: form.includeUpiPaymentInstructions,
							onChange: (e) => setForm((prev) => ({
								...prev,
								includeUpiPaymentInstructions: e.target.checked
							})),
							className: "h-4 w-4 accent-teal-700 shrink-0"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-slate-700",
							children: t("settings.whatsapp.placeholdersTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5",
							children: supportedPlaceholders.map((token) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: isReadOnly,
								onClick: () => handleInsertPlaceholder(token),
								className: "rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:text-teal-800 disabled:opacity-50 cursor-pointer",
								children: token
							}, token))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-4 lg:grid-cols-2",
						children: TEMPLATE_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-xl border p-4 space-y-2 ${activeKey === key ? "border-teal-600/60 bg-teal-50/20" : "border-slate-200 bg-white"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: `wa-template-${key}`,
										className: "block text-xs font-semibold text-slate-900",
										children: t(`settings.whatsapp.templates.${key}.label`)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500 mt-0.5",
										children: t(`settings.whatsapp.templates.${key}.description`)
									})] }), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setForm((prev) => ({
											...prev,
											templates: {
												...prev.templates,
												[key]: defaultTemplates[key]
											}
										})),
										className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
											className: "h-3 w-3",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("settings.whatsapp.defaultButton") })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									id: `wa-template-${key}`,
									rows: 4,
									maxLength: 1e3,
									disabled: isReadOnly || saveMutation.isPending,
									onFocus: () => setActiveKey(key),
									value: form.templates[key],
									onChange: (e) => setForm((prev) => ({
										...prev,
										templates: {
											...prev.templates,
											[key]: e.target.value
										}
									})),
									className: "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-sans text-slate-800 disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-slate-400 text-right tabular-nums",
									children: [form.templates[key].length, "/1000"]
								})
							]
						}, key))
					}),
					!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saveMutation.isPending,
							onClick: () => setForm((prev) => ({
								...prev,
								templates: { ...defaultTemplates }
							})),
							className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
								className: "h-3.5 w-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("settings.whatsapp.resetAllButton") })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: saveMutation.isPending,
							className: "min-h-[42px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
							children: saveMutation.isPending ? t("settings.whatsapp.savingButton") : t("settings.whatsapp.saveButton")
						})]
					})
				]
			})
		]
	});
}
// src/features/shop/DocumentBrandingSection.tsx
var PRIMARY_PRESET_COLORS = [
	{
		labelKey: "dailyDoodhTeal",
		hex: "#00897B"
	},
	{
		labelKey: "pineGreen",
		hex: "#0F766E"
	},
	{
		labelKey: "dairyBlue",
		hex: "#1D4ED8"
	},
	{
		labelKey: "indigo",
		hex: "#4338CA"
	},
	{
		labelKey: "warmAmber",
		hex: "#B45309"
	},
	{
		labelKey: "berryRed",
		hex: "#BE123C"
	}
];
var ACCENT_PRESET_COLORS = [
	{
		labelKey: "darkSlate",
		hex: "#0F172A"
	},
	{
		labelKey: "charcoal",
		hex: "#1E293B"
	},
	{
		labelKey: "deepForest",
		hex: "#14532D"
	},
	{
		labelKey: "midnight",
		hex: "#1E1B4B"
	},
	{
		labelKey: "espresso",
		hex: "#431407"
	}
];
var MAX_LOGO_BYTES = 1048576;
var ALLOWED_IMAGE_MIME_TYPES = /* @__PURE__ */ new Set([
	"image/png",
	"image/jpeg",
	"image/webp"
]);
var HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
function hasUnsafeHtmlChars(value) {
	return value.includes("<") || value.includes(">") || /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i.test(value);
}
function toFormState(s) {
	return {
		displayName: s.displayName ?? "",
		tagline: s.tagline ?? "",
		businessAddress: s.businessAddress ?? "",
		contactMobile: s.contactMobile ?? "",
		whatsappNumber: s.whatsappNumber ?? "",
		primaryColor: s.primaryColor || "#00897B",
		accentColor: s.accentColor || "#0F172A",
		invoiceFooterNote: s.invoiceFooterNote ?? "",
		termsAndConditions: s.termsAndConditions ?? "",
		showLogo: s.showLogo,
		showCustomerMobileAndAddress: s.showCustomerMobileAndAddress,
		showDeliverySummary: s.showDeliverySummary,
		showPoweredByDailyDoodh: s.showPoweredByDailyDoodh,
		showPreviousBalanceOnInvoice: s.showPreviousBalanceOnInvoice,
		showPaymentInstructionsOnInvoice: s.showPaymentInstructionsOnInvoice
	};
}
function computeInitials(name) {
	const words = name.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
	if (words.length === 0) return "DD";
	if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
	return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
function DocumentBrandingSection({ shop, isReadOnly }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const fileInputRef = (0, import_react.useRef)(null);
	const settingsQuery = useQuery({
		queryKey: ["shop-document-settings"],
		queryFn: () => shopApi.getDocumentSettings()
	});
	const [form, setForm] = (0, import_react.useState)({
		displayName: shop?.shopName ?? "",
		tagline: "",
		businessAddress: shop?.address ?? "",
		contactMobile: shop?.mobile ?? "",
		whatsappNumber: shop?.whatsappNumber ?? "",
		primaryColor: "#00897B",
		accentColor: "#0F172A",
		invoiceFooterNote: shop?.invoiceFooterNote ?? "",
		termsAndConditions: "",
		showLogo: true,
		showCustomerMobileAndAddress: true,
		showDeliverySummary: true,
		showPoweredByDailyDoodh: true,
		showPreviousBalanceOnInvoice: shop?.showPreviousBalanceOnInvoice ?? true,
		showPaymentInstructionsOnInvoice: shop?.showPaymentInstructionsOnInvoice ?? true
	});
	const [savedSnapshot, setSavedSnapshot] = (0, import_react.useState)(null);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [confirmResetOpen, setConfirmResetOpen] = (0, import_react.useState)(false);
	const [logoImgFailed, setLogoImgFailed] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (settingsQuery.data) {
			const next = toFormState(settingsQuery.data);
			setForm(next);
			setSavedSnapshot(next);
			setLogoImgFailed(false);
		}
	}, [settingsQuery.data]);
	const invalidateBrandingQueries = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["shop-document-settings"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-profile"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
		]);
	};
	const saveMutation = useMutation({
		mutationFn: () => shopApi.updateDocumentSettings({
			displayName: form.displayName.trim() || null,
			tagline: form.tagline.trim() || null,
			businessAddress: form.businessAddress.trim() || null,
			contactMobile: form.contactMobile.trim() || null,
			whatsappNumber: form.whatsappNumber.trim() || null,
			primaryColor: form.primaryColor.trim().toUpperCase(),
			accentColor: form.accentColor.trim().toUpperCase(),
			invoiceFooterNote: form.invoiceFooterNote.trim() || null,
			termsAndConditions: form.termsAndConditions.trim() || null,
			showLogo: form.showLogo,
			showCustomerMobileAndAddress: form.showCustomerMobileAndAddress,
			showDeliverySummary: form.showDeliverySummary,
			showPoweredByDailyDoodh: form.showPoweredByDailyDoodh,
			showPreviousBalanceOnInvoice: form.showPreviousBalanceOnInvoice,
			showPaymentInstructionsOnInvoice: form.showPaymentInstructionsOnInvoice
		}),
		onSuccess: async (updated) => {
			const next = toFormState(updated);
			setForm(next);
			setSavedSnapshot(next);
			setFeedback({
				type: "success",
				message: t("shop:settings.branding.saveSuccess")
			});
			await invalidateBrandingQueries();
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.branding.saveError")
			});
		}
	});
	const resetMutation = useMutation({
		mutationFn: () => shopApi.updateDocumentSettings({ resetToDefaults: true }),
		onSuccess: async (updated) => {
			setConfirmResetOpen(false);
			const next = toFormState(updated);
			setForm(next);
			setSavedSnapshot(next);
			setFeedback({
				type: "success",
				message: t("shop:settings.branding.resetSuccess")
			});
			await invalidateBrandingQueries();
		},
		onError: (err) => {
			setConfirmResetOpen(false);
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.branding.resetError")
			});
		}
	});
	const uploadLogoMutation = useMutation({
		mutationFn: (file) => shopApi.uploadDocumentLogo(file),
		onSuccess: async (updated) => {
			setLogoImgFailed(false);
			setFeedback({
				type: "success",
				message: t("shop:settings.branding.uploadLogoSuccess")
			});
			queryClient.setQueryData(["shop-document-settings"], updated);
			await invalidateBrandingQueries();
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.branding.uploadLogoError")
			});
		}
	});
	const removeLogoMutation = useMutation({
		mutationFn: () => shopApi.removeDocumentLogo(),
		onSuccess: async (updated) => {
			setLogoImgFailed(false);
			setFeedback({
				type: "success",
				message: t("shop:settings.branding.removeLogoSuccess")
			});
			queryClient.setQueryData(["shop-document-settings"], updated);
			await invalidateBrandingQueries();
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:settings.branding.removeLogoError")
			});
		}
	});
	const handleFileChange = (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file || isReadOnly) return;
		setFeedback(null);
		if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
			setFeedback({
				type: "error",
				message: t("shop:settings.branding.invalidFileFormat")
			});
			return;
		}
		if (file.size === 0 || file.size > MAX_LOGO_BYTES) {
			setFeedback({
				type: "error",
				message: t("shop:settings.branding.fileTooLarge")
			});
			return;
		}
		uploadLogoMutation.mutate(file);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (isReadOnly) return;
		setFeedback(null);
		if (!HEX_COLOR_RE.test(form.primaryColor.trim())) {
			setFeedback({
				type: "error",
				message: t("shop:settings.branding.invalidPrimaryColor")
			});
			return;
		}
		if (!HEX_COLOR_RE.test(form.accentColor.trim())) {
			setFeedback({
				type: "error",
				message: t("shop:settings.branding.invalidAccentColor")
			});
			return;
		}
		for (const [labelKey, val] of [
			["displayName", form.displayName],
			["tagline", form.tagline],
			["businessAddress", form.businessAddress],
			["invoiceFooterNote", form.invoiceFooterNote],
			["termsAndConditions", form.termsAndConditions]
		]) if (hasUnsafeHtmlChars(val)) {
			setFeedback({
				type: "error",
				message: t("shop:settings.branding.unsafeHtmlError", { label: t(`shop:settings.branding.labelsForSafety.${labelKey}`) })
			});
			return;
		}
		saveMutation.mutate();
	};
	if (settingsQuery.isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:settings.branding.loadingLabel") });
	if (settingsQuery.isError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
		children: settingsQuery.error instanceof Error ? settingsQuery.error.message : t("shop:settings.branding.loadError")
	});
	const settings = settingsQuery.data;
	const activeLogoSrc = settings?.logoUrl && !logoImgFailed ? `${settings.logoUrl}${settings.logoMeta?.id ? `?v=${encodeURIComponent(settings.logoMeta.id)}` : ""}` : null;
	const hasUnsavedChanges = savedSnapshot ? JSON.stringify(form) !== JSON.stringify(savedSnapshot) : false;
	const isBusy = saveMutation.isPending || resetMutation.isPending || uploadLogoMutation.isPending || removeLogoMutation.isPending;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			settings && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpiPaymentQrSection, {
				settings,
				isReadOnly
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)] gap-6 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6",
					children: [
						feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "status",
							className: `rounded-xl border p-3.5 text-sm flex items-start gap-2 ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
							children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.message })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between border-b border-slate-100 pb-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900",
									children: t("shop:settings.branding.logoTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:settings.branding.logoHelper")
								})] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "shrink-0",
									children: activeLogoSrc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: activeLogoSrc,
										alt: t("shop:settings.branding.uploadedLogoAlt"),
										onError: () => setLogoImgFailed(true),
										className: "h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-16 w-16 rounded-xl flex items-center justify-center font-bold text-lg",
										style: {
											backgroundColor: HEX_COLOR_RE.test(form.primaryColor) ? form.primaryColor : "#00897B",
											color: "#FFFFFF"
										},
										children: computeInitials(form.displayName)
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 min-w-0 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs text-slate-600",
										children: settings?.logoMeta ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											t("shop:settings.branding.activeLogoLabel"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono font-medium text-slate-800",
												children: [
													settings.logoMeta.mimeType === "image/png" ? "PNG" : "JPEG",
													" ",
													"· ",
													settings.logoMeta.width,
													"×",
													settings.logoMeta.height,
													"px ·",
													" ",
													Math.max(1, Math.round(settings.logoMeta.byteSize / 1024)),
													" KB"
												]
											})
										] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											t("shop:settings.branding.noLogoPrefix"),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: computeInitials(form.displayName)
											}),
											t("shop:settings.branding.noLogoSuffix")
										] })
									}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: fileInputRef,
												type: "file",
												accept: "image/png,image/jpeg,image/webp",
												onChange: handleFileChange,
												className: "sr-only",
												"aria-label": t("shop:settings.branding.uploadInputAria")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isBusy,
												onClick: () => fileInputRef.current?.click(),
												className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [settings?.hasLogo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadLogoMutation.isPending ? t("shop:settings.branding.uploading") : settings?.hasLogo ? t("shop:settings.branding.replaceLogo") : t("shop:settings.branding.uploadLogo") })]
											}),
											settings?.hasLogo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isBusy,
												onClick: () => removeLogoMutation.mutate(),
												className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: removeLogoMutation.isPending ? t("shop:settings.branding.removing") : t("shop:settings.branding.removeLogo") })]
											})
										]
									})]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2",
									children: t("shop:settings.branding.headerSectionTitle")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700 mb-1",
											children: t("shop:settings.branding.shopDisplayName")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 140,
											disabled: isReadOnly || isBusy,
											value: form.displayName,
											onChange: (e) => setForm((f) => ({
												...f,
												displayName: e.target.value
											})),
											placeholder: settings?.shopName ?? t("shop:settings.branding.shopDisplayNamePlaceholder"),
											className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700 mb-1",
											children: t("shop:settings.branding.businessTagline")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 140,
											disabled: isReadOnly || isBusy,
											value: form.tagline,
											onChange: (e) => setForm((f) => ({
												...f,
												tagline: e.target.value
											})),
											placeholder: t("shop:settings.branding.businessTaglinePlaceholder"),
											className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700 mb-1",
											children: t("shop:settings.branding.contactNumberOnBills")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "tel",
											maxLength: 16,
											disabled: isReadOnly || isBusy,
											value: form.contactMobile,
											onChange: (e) => setForm((f) => ({
												...f,
												contactMobile: e.target.value
											})),
											placeholder: settings?.defaultContactMobile ?? t("shop:settings.branding.contactNumberPlaceholder"),
											className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700 mb-1",
											children: t("shop:settings.branding.whatsappNumber")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "tel",
											maxLength: 16,
											disabled: isReadOnly || isBusy,
											value: form.whatsappNumber,
											onChange: (e) => setForm((f) => ({
												...f,
												whatsappNumber: e.target.value
											})),
											placeholder: t("shop:settings.branding.whatsappPlaceholder"),
											className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("shop:settings.branding.businessAddressOnBills")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 2,
									maxLength: 300,
									disabled: isReadOnly || isBusy,
									value: form.businessAddress,
									onChange: (e) => setForm((f) => ({
										...f,
										businessAddress: e.target.value
									})),
									placeholder: settings?.defaultBusinessAddress,
									className: "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2",
								children: t("shop:settings.branding.brandColorsTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-5 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700",
											children: t("shop:settings.branding.primaryBrandColor")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "color",
												"aria-label": t("shop:settings.branding.primaryColorPickerAria"),
												disabled: isReadOnly || isBusy,
												value: HEX_COLOR_RE.test(form.primaryColor) ? form.primaryColor : "#00897B",
												onChange: (e) => setForm((f) => ({
													...f,
													primaryColor: e.target.value.toUpperCase()
												})),
												className: "h-11 w-12 shrink-0 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer disabled:opacity-50"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 7,
												disabled: isReadOnly || isBusy,
												value: form.primaryColor,
												onChange: (e) => setForm((f) => ({
													...f,
													primaryColor: e.target.value.toUpperCase()
												})),
												placeholder: "#00897B",
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase disabled:bg-slate-50"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-2 pt-1",
											children: PRIMARY_PRESET_COLORS.map((swatch) => {
												const swatchLabel = t(`shop:settings.branding.presets.${swatch.labelKey}`);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: isReadOnly || isBusy,
													title: `${swatchLabel} (${swatch.hex})`,
													"aria-label": t("shop:settings.branding.selectPrimaryColorAria", { label: swatchLabel }),
													onClick: () => setForm((f) => ({
														...f,
														primaryColor: swatch.hex
													})),
													className: `h-7 w-7 rounded-lg border transition-transform cursor-pointer ${form.primaryColor.toUpperCase() === swatch.hex ? "ring-2 ring-offset-1 ring-slate-900 border-white scale-105" : "border-slate-300 hover:scale-105"}`,
													style: { backgroundColor: swatch.hex }
												}, swatch.hex);
											})
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700",
											children: t("shop:settings.branding.accentHeadingColor")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "color",
												"aria-label": t("shop:settings.branding.accentColorPickerAria"),
												disabled: isReadOnly || isBusy,
												value: HEX_COLOR_RE.test(form.accentColor) ? form.accentColor : "#0F172A",
												onChange: (e) => setForm((f) => ({
													...f,
													accentColor: e.target.value.toUpperCase()
												})),
												className: "h-11 w-12 shrink-0 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer disabled:opacity-50"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 7,
												disabled: isReadOnly || isBusy,
												value: form.accentColor,
												onChange: (e) => setForm((f) => ({
													...f,
													accentColor: e.target.value.toUpperCase()
												})),
												placeholder: "#0F172A",
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase disabled:bg-slate-50"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-2 pt-1",
											children: ACCENT_PRESET_COLORS.map((swatch) => {
												const swatchLabel = t(`shop:settings.branding.presets.${swatch.labelKey}`);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: isReadOnly || isBusy,
													title: `${swatchLabel} (${swatch.hex})`,
													"aria-label": t("shop:settings.branding.selectAccentColorAria", { label: swatchLabel }),
													onClick: () => setForm((f) => ({
														...f,
														accentColor: swatch.hex
													})),
													className: `h-7 w-7 rounded-lg border transition-transform cursor-pointer ${form.accentColor.toUpperCase() === swatch.hex ? "ring-2 ring-offset-1 ring-slate-900 border-white scale-105" : "border-slate-300 hover:scale-105"}`,
													style: { backgroundColor: swatch.hex }
												}, swatch.hex);
											})
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2",
								children: t("shop:settings.branding.footerTermsTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("shop:settings.branding.customInvoiceFooter")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 2,
									maxLength: 400,
									disabled: isReadOnly || isBusy,
									value: form.invoiceFooterNote,
									onChange: (e) => setForm((f) => ({
										...f,
										invoiceFooterNote: e.target.value
									})),
									placeholder: t("shop:settings.branding.customInvoiceFooterPlaceholder"),
									className: "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("shop:settings.branding.termsAndConditions")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 3,
									maxLength: 600,
									disabled: isReadOnly || isBusy,
									value: form.termsAndConditions,
									onChange: (e) => setForm((f) => ({
										...f,
										termsAndConditions: e.target.value
									})),
									placeholder: t("shop:settings.branding.termsPlaceholder"),
									className: "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2",
									children: t("shop:settings.branding.togglesTitle")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:settings.branding.togglesHelper")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2 rounded-xl border border-slate-200 p-4 text-sm",
									children: [
										"showLogo",
										"showCustomerMobileAndAddress",
										"showDeliverySummary",
										"showPoweredByDailyDoodh",
										"showPreviousBalanceOnInvoice",
										"showPaymentInstructionsOnInvoice"
									].map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex min-h-[38px] items-center justify-between gap-3 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-800 font-medium",
											children: t(`shop:settings.branding.toggles.${key}`)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											disabled: isReadOnly || isBusy,
											checked: form[key],
											onChange: (e) => setForm((f) => ({
												...f,
												[key]: e.target.checked
											})),
											className: "h-4 w-4 accent-teal-700 shrink-0"
										})]
									}, key))
								})
							]
						}),
						!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-2 space-y-3",
							children: [confirmResetOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:settings.branding.confirmResetText") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: isBusy,
										onClick: () => setConfirmResetOpen(false),
										className: "min-h-[36px] rounded-lg border border-amber-300 bg-white px-3 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer",
										children: t("common:actions.cancel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: isBusy,
										onClick: () => resetMutation.mutate(),
										className: "min-h-[36px] rounded-lg bg-amber-700 px-3 font-semibold text-white hover:bg-amber-800 cursor-pointer",
										children: resetMutation.isPending ? t("shop:settings.branding.resetting") : t("shop:settings.branding.confirmReset")
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isBusy,
									onClick: () => setConfirmResetOpen(true),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:settings.branding.resetToDefaults") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: isBusy,
									className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
									children: saveMutation.isPending ? t("common:actions.saving") : t("shop:settings.branding.saveBrandingButton")
								})]
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "xl:sticky xl:top-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SampleInvoicePreviewCard, {
						displayName: form.displayName,
						initials: computeInitials(form.displayName),
						tagline: form.tagline,
						businessAddress: form.businessAddress,
						contactMobile: form.contactMobile,
						whatsappNumber: form.whatsappNumber,
						primaryColor: form.primaryColor,
						accentColor: form.accentColor,
						invoiceFooterNote: form.invoiceFooterNote,
						termsAndConditions: form.termsAndConditions,
						logoPreviewSrc: activeLogoSrc,
						showLogo: form.showLogo,
						showCustomerMobileAndAddress: form.showCustomerMobileAndAddress,
						showDeliverySummary: form.showDeliverySummary,
						showPoweredByDailyDoodh: form.showPoweredByDailyDoodh,
						showPreviousBalanceOnInvoice: form.showPreviousBalanceOnInvoice,
						showPaymentInstructionsOnInvoice: form.showPaymentInstructionsOnInvoice,
						upiId: settings?.upiId ?? shop?.upiId,
						upiDisplayName: settings?.effectiveUpiPayeeName ?? shop?.upiDisplayName,
						bankPaymentInstructions: settings?.bankPaymentInstructions ?? shop?.bankPaymentInstructions,
						enableUpiQr: settings?.enableUpiQr,
						showUpiQrOnInvoices: settings?.showUpiQrOnInvoices,
						upiQrDataUrl: settings?.upiQrDataUrl,
						hasUnsavedChanges
					})
				})]
			}),
			settings && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppSettingsSection, {
				settings,
				isReadOnly
			})
		]
	});
}
export { DocumentBrandingSection as t };
