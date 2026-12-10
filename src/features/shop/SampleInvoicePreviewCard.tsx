import { useTranslation } from 'react-i18next';
import { DailyDoodhLogo } from '../../components/DailyDoodhLogo';

export interface SampleInvoicePreviewProps {
  displayName: string;
  initials: string;
  tagline: string;
  businessAddress: string;
  contactMobile: string;
  whatsappNumber: string;
  primaryColor: string;
  accentColor: string;
  invoiceFooterNote: string;
  termsAndConditions: string;
  logoPreviewSrc: string | null;
  showLogo: boolean;
  showCustomerMobileAndAddress: boolean;
  showDeliverySummary: boolean;
  showPoweredByDailyDoodh: boolean;
  showPreviousBalanceOnInvoice: boolean;
  showPaymentInstructionsOnInvoice: boolean;
  upiId?: string | null;
  upiDisplayName?: string | null;
  bankPaymentInstructions?: string | null;
  enableUpiQr?: boolean;
  showUpiQrOnInvoices?: boolean;
  upiQrDataUrl?: string | null;
  hasUnsavedChanges: boolean;
}

function getReadableOnColor(hex: string): string {
  const clean = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.replace('#', '') : '00897B';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const lum =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.42 ? '#0F172A' : '#FFFFFF';
}

function formatPreviewMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile;
}

export function SampleInvoicePreviewCard(props: SampleInvoicePreviewProps) {
  const { t } = useTranslation('shop');
  const primary = /^#[0-9A-Fa-f]{6}$/.test(props.primaryColor)
    ? props.primaryColor
    : '#00897B';
  const accent = /^#[0-9A-Fa-f]{6}$/.test(props.accentColor)
    ? props.accentColor
    : '#0F172A';
  const onPrimary = getReadableOnColor(primary);

  const normalizedMob = props.contactMobile.replace(/\D/g, '');
  const normalizedWa = props.whatsappNumber.replace(/\D/g, '');
  const contactItems = [
    props.contactMobile.trim()
      ? `Mob: ${formatPreviewMobile(props.contactMobile.trim())}`
      : null,
    props.whatsappNumber.trim() && normalizedWa !== normalizedMob
      ? `WA: ${formatPreviewMobile(props.whatsappNumber.trim())}`
      : null,
  ].filter(Boolean);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {t('settings.preview.title')}
          </h3>
          <p className="text-xs text-slate-500">
            {t('settings.preview.subtitle')}
          </p>
        </div>
        {props.hasUnsavedChanges && (
          <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5">
            {t('settings.preview.unsavedBadge')}
          </span>
        )}
      </div>

      {/* Simulated A4 Sheet */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs text-[11px] leading-snug">
        <div className="h-1.5 w-full" style={{ backgroundColor: primary }} />

        <div className="p-4 sm:p-5 space-y-3.5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {props.showLogo && (
                <div className="shrink-0">
                  {props.logoPreviewSrc ? (
                    <img
                      src={props.logoPreviewSrc}
                      alt={t('settings.preview.logoPreviewAlt', {
                        name:
                          props.displayName ||
                          t('settings.preview.defaultShopName'),
                      })}
                      className="h-11 w-11 rounded-lg object-contain border border-slate-200 bg-white"
                    />
                  ) : (
                    <div
                      className="h-11 w-11 rounded-lg flex items-center justify-center font-bold text-sm"
                      style={{ backgroundColor: primary, color: onPrimary }}
                    >
                      {props.initials || 'DD'}
                    </div>
                  )}
                </div>
              )}

              <div className="min-w-0 space-y-0.5">
                <div
                  className="text-sm font-bold truncate"
                  style={{ color: accent }}
                >
                  {props.displayName.trim() || 'Your Dairy Shop'}
                </div>
                {props.tagline.trim() && (
                  <div
                    className="text-[11px] font-semibold"
                    style={{ color: primary }}
                  >
                    {props.tagline.trim()}
                  </div>
                )}
                {props.businessAddress.trim() && (
                  <div className="text-[10px] text-slate-600 line-clamp-2">
                    {props.businessAddress.trim()}
                  </div>
                )}
                {contactItems.length > 0 && (
                  <div className="text-[10px] text-slate-500">
                    {contactItems.join(' · ')}
                  </div>
                )}
              </div>
            </div>

            <div className="text-right shrink-0 space-y-0.5">
              {props.showPoweredByDailyDoodh && (
                <div className="inline-flex items-center justify-end gap-1.5 mb-1">
                  <DailyDoodhLogo variant="icon" size="xs" alt="DailyDoodh" />
                  <div className="text-left leading-none">
                    <div className="text-[10.5px] font-bold tracking-tight text-[#193E52]">
                      <span className="text-[#347EAA]">daily</span>doodh
                    </div>
                    <div className="text-[7.5px] font-medium text-[#347EAA]">
                      Fresh Milk to Your Doorstep
                    </div>
                  </div>
                </div>
              )}
              <div
                className="text-[9.5px] font-bold tracking-wide"
                style={{ color: primary }}
              >
                MONTHLY MILK INVOICE
              </div>
              <div
                className="text-xs font-bold font-mono"
                style={{ color: accent }}
              >
                INV-2026-0042
              </div>
              <div className="text-[9.5px] text-slate-500">
                Nov 2026 · Status: UNPAID
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Info Boxes */}
          <div
            className={`grid gap-2.5 ${
              props.showDeliverySummary
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1'
            }`}
          >
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-0.5">
              <div
                className="text-[9px] font-bold tracking-wider"
                style={{ color: primary }}
              >
                BILLED TO
              </div>
              <div className="font-bold text-xs" style={{ color: accent }}>
                Anita Sharma
              </div>
              {props.showCustomerMobileAndAddress ? (
                <>
                  <div className="text-[10px] text-slate-600">
                    Code: CUST-0014 · Mob: +91 98111 22233
                  </div>
                  <div className="text-[10px] text-slate-500">
                    B-204 Serenity Flats, Ahmedabad
                  </div>
                </>
              ) : (
                <div className="text-[10px] text-slate-600">
                  Customer Code: CUST-0014 · 01 Nov – 30 Nov 2026
                </div>
              )}
            </div>

            {props.showDeliverySummary && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-0.5">
                <div
                  className="text-[9px] font-bold tracking-wider"
                  style={{ color: primary }}
                >
                  BILLING &amp; DELIVERY SUMMARY
                </div>
                <div className="flex justify-between text-[10px] text-slate-600">
                  <span>Delivered Days</span>
                  <span className="font-semibold" style={{ color: accent }}>
                    30 days
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-600">
                  <span>Delivery Visits</span>
                  <span className="font-semibold" style={{ color: accent }}>
                    30 visits
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-600">
                  <span>Billing Period</span>
                  <span className="font-semibold" style={{ color: accent }}>
                    01–30 Nov 2026
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Line Items Table */}
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <div
              className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-2.5 py-1.5 text-[10px] font-bold"
              style={{ backgroundColor: primary, color: onPrimary }}
            >
              <span>Product</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Rate</span>
              <span className="text-right">Amount</span>
            </div>
            <div className="divide-y divide-slate-100 bg-white">
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-2.5 py-1.5 text-[10.5px]">
                <span className="font-medium text-slate-800">
                  A2 Gir Cow Milk
                </span>
                <span className="text-right text-slate-600 font-mono">
                  30 L
                </span>
                <span className="text-right text-slate-600 font-mono">
                  ₹80/L
                </span>
                <span
                  className="text-right font-semibold font-mono"
                  style={{ color: accent }}
                >
                  ₹2,400
                </span>
              </div>
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-2.5 py-1.5 text-[10.5px] bg-slate-50/50">
                <span className="font-medium text-slate-800">Fresh Curd</span>
                <span className="text-right text-slate-600 font-mono">
                  2 kg
                </span>
                <span className="text-right text-slate-600 font-mono">
                  ₹100/kg
                </span>
                <span
                  className="text-right font-semibold font-mono"
                  style={{ color: accent }}
                >
                  ₹200
                </span>
              </div>
            </div>
          </div>

          {/* Summary & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-2 text-[10px]">
              {props.enableUpiQr &&
              props.showUpiQrOnInvoices &&
              props.upiQrDataUrl &&
              props.upiId ? (
                <div
                  className="rounded-lg border p-2 flex items-start gap-2"
                  style={{
                    borderColor: `${primary}55`,
                    backgroundColor: `${primary}0D`,
                  }}
                >
                  <img
                    src={props.upiQrDataUrl}
                    alt={t('settings.preview.upiQrAlt')}
                    className="h-12 w-12 shrink-0 rounded border border-slate-200 bg-white p-0.5 object-contain"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className="font-bold text-[9px] tracking-wide"
                      style={{ color: primary }}
                    >
                      SCAN &amp; PAY · CURRENT SHOP UPI
                    </div>
                    <div className="font-semibold text-[9.5px] text-slate-900 truncate">
                      {props.upiDisplayName || props.displayName || 'Shop'}
                    </div>
                    <div className="font-mono text-[9.5px] text-slate-700 break-all">
                      {props.upiId}
                    </div>
                    <div className="text-[8.5px] text-slate-500">
                      Enter payable amount manually
                    </div>
                  </div>
                </div>
              ) : (
                props.showPaymentInstructionsOnInvoice &&
                (props.upiId || props.bankPaymentInstructions) && (
                  <div>
                    <div
                      className="font-bold text-[9.5px]"
                      style={{ color: primary }}
                    >
                      PAYMENT INSTRUCTIONS
                    </div>
                    {props.upiId && (
                      <div className="text-slate-700">
                        UPI: <span className="font-mono">{props.upiId}</span>
                      </div>
                    )}
                    {props.bankPaymentInstructions && (
                      <div className="text-slate-600 line-clamp-2">
                        {props.bankPaymentInstructions}
                      </div>
                    )}
                  </div>
                )
              )}

              {props.termsAndConditions.trim() && (
                <div>
                  <div
                    className="font-bold text-[9.5px]"
                    style={{ color: primary }}
                  >
                    TERMS &amp; CONDITIONS
                  </div>
                  <div className="text-slate-600 whitespace-pre-line">
                    {props.termsAndConditions.trim()}
                  </div>
                </div>
              )}

              <div>
                <div className="font-semibold" style={{ color: primary }}>
                  Thank you for choosing{' '}
                  {props.displayName.trim() || 'our dairy'}!
                </div>
                {props.invoiceFooterNote.trim() && (
                  <div className="text-slate-500 whitespace-pre-line mt-0.5">
                    {props.invoiceFooterNote.trim()}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/80 overflow-hidden">
              <div className="h-0.5 w-full" style={{ backgroundColor: primary }} />
              <div className="p-2.5 space-y-1 text-[10px]">
                <div className="flex justify-between text-slate-600">
                  <span>Original Invoice Total</span>
                  <span className="font-semibold font-mono" style={{ color: accent }}>
                    ₹2,600
                  </span>
                </div>
                {props.showPreviousBalanceOnInvoice && (
                  <div className="flex justify-between text-slate-600">
                    <span>Previous Dues (at Issue)</span>
                    <span className="font-mono">₹400</span>
                  </div>
                )}
                <div className="border-t border-slate-200 pt-1 flex justify-between font-bold">
                  <span style={{ color: primary }}>
                    {props.showPreviousBalanceOnInvoice
                      ? 'Total Payable at Issue'
                      : 'Net Payable at Issue'}
                  </span>
                  <span className="font-mono" style={{ color: primary }}>
                    {props.showPreviousBalanceOnInvoice ? '₹3,000' : '₹2,600'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[9.5px] text-slate-400">
            <span>
              Thank you for your business!
              {props.showPoweredByDailyDoodh
                ? ' · Powered by DailyDoodh — Fresh Milk to Your Doorstep'
                : ''}
            </span>
            <span className="font-semibold">Page 1 of 1</span>
          </div>
        </div>
      </div>
    </div>
  );
}
