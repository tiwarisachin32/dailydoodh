import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import type { Types } from 'mongoose';
import {
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  INVOICE_LINE_TYPES,
  INVOICE_PAYMENT_STATUS,
  INVOICE_STATUS,
  INVOICE_TYPES,
  type ProductBaseUnit,
  type ProductDisplayUnit,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { InvoiceDeliverySourceModel } from '../models/InvoiceDeliverySource.ts';
import { InvoiceLineModel } from '../models/InvoiceLine.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopLogoAssetModel } from '../models/ShopLogoAsset.ts';
import { AppError } from '../utils/errors.ts';
import {
  DEFAULT_BRAND_ACCENT_COLOR,
  DEFAULT_BRAND_PRIMARY_COLOR,
  formatDefaultShopAddress,
  getShopInitials,
  normalizeAssetBuffer,
  normalizeHexColor,
} from './documentBrandingService.ts';
import {
  drawDailyDoodhPlatformHeaderBadge,
  loadDailyDoodhPlatformIconBuffer,
  PLATFORM_BRAND_COLORS,
  PLATFORM_BRAND_NAME,
  PLATFORM_BRAND_TAGLINE,
} from '../utils/pdfShared.ts';
import {
  generateFixedUpiQrPngBuffer,
  resolveShopUpiSettings,
} from './upiQrService.ts';

const PAGE_WIDTH = 595.28; // A4 portrait width in pt
const PAGE_HEIGHT = 841.89; // A4 portrait height in pt
const MARGIN_X = 40;
const MARGIN_TOP = 36;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 515.28 pt
const PAGE_CONTENT_BOTTOM = 772;
const FOOTER_Y = 796;

const COLORS = {
  white: '#FFFFFF',
  teal: '#00897B',
  tealDark: '#00695C',
  tealTint: '#F0FDFA',
  tealBorder: '#99F6E4',
  slateDark: '#0F172A',
  slateText: '#334155',
  slateMuted: '#64748B',
  border: '#CBD5E1',
  borderLight: '#E2E8F0',
  stripe: '#F8FAFC',
  red: '#B91C1C',
  redTint: '#FEF2F2',
  redBorder: '#FECACA',
  amber: '#92400E',
  amberTint: '#FFFBEB',
  amberBorder: '#FDE68A',
  emerald: '#047857',
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getOnColor(hex: string): string {
  return getRelativeLuminance(hex) > 0.42 ? COLORS.slateDark : COLORS.white;
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(r1 * (1 - w) + r2 * w);
  const g = Math.round(g1 * (1 - w) + g2 * w);
  const b = Math.round(b1 * (1 - w) + b2 * w);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveFontPaths(): { regular: string | null; bold: string | null } {
  const regularCandidates = [
    path.resolve(__dirname, '../../assets/fonts/NotoSans-Regular.ttf'),
    path.resolve(process.cwd(), 'server/assets/fonts/NotoSans-Regular.ttf'),
    '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  ];
  const boldCandidates = [
    path.resolve(__dirname, '../../assets/fonts/NotoSans-Bold.ttf'),
    path.resolve(process.cwd(), 'server/assets/fonts/NotoSans-Bold.ttf'),
    '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  ];

  const regular = regularCandidates.find((p) => fs.existsSync(p)) ?? null;
  const bold = boldCandidates.find((p) => fs.existsSync(p)) ?? null;
  return { regular, bold };
}

function resolveSafeLocalOrDataLogo(logoUrl: unknown): Buffer | null {
  if (typeof logoUrl !== 'string') return null;
  const trimmed = logoUrl.trim();
  if (!trimmed) return null;

  // Allow strictly inline PNG/JPEG base64 data URIs up to 512 KB (no SVG/HTML/external fetch)
  const dataMatch = trimmed.match(
    /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/i
  );
  if (dataMatch) {
    try {
      const buf = Buffer.from(dataMatch[2], 'base64');
      if (buf.length > 0 && buf.length <= 512 * 1024) {
        return buf;
      }
    } catch {
      return null;
    }
    return null;
  }

  // Never fetch remote HTTP/HTTPS URLs from backend PDF generation
  if (/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  // Only allow local static assets strictly inside public/assets/
  const cleaned = trimmed.replace(/^\/+/, '');
  if (!cleaned.startsWith('assets/')) {
    return null;
  }
  const assetsRoot = path.resolve(process.cwd(), 'public', 'assets');
  const resolved = path.resolve(process.cwd(), 'public', cleaned);
  if (!resolved.startsWith(assetsRoot + path.sep)) {
    return null;
  }
  const ext = path.extname(resolved).toLowerCase();
  if (ext !== '.png' && ext !== '.jpg' && ext !== '.jpeg') {
    return null;
  }
  try {
    if (!fs.existsSync(resolved)) return null;
    const stat = fs.statSync(resolved);
    if (!stat.isFile() || stat.size <= 0 || stat.size > 512 * 1024) {
      return null;
    }
    return fs.readFileSync(resolved);
  } catch {
    return null;
  }
}

export function formatIndianInrFromPaise(
  paise: number,
  currencyGlyph = '₹'
): string {
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;
  const hasDecimals = absPaise % 100 !== 0;
  const formattedNumber = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(rupees);
  return `${isNegative ? '-' : ''}${currencyGlyph}${formattedNumber}`;
}

function formatBillingMonthLabel(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) {
    return ym;
  }
  const dt = new Date(Date.UTC(y, m - 1, 1));
  const monthName = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
  return `${monthName} (${ym})`;
}

function formatBusinessDateDisplay(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Unavailable';
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(dateStr);
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

function formatMobileDisplay(mobile: string | null | undefined): string {
  if (!mobile) return '—';
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile;
}

function formatQuantityDisplay(
  quantityBase: number | null | undefined,
  baseUnit: ProductBaseUnit | string | null | undefined,
  displayUnit?: ProductDisplayUnit | string | null
): string {
  if (quantityBase == null || !Number.isFinite(quantityBase) || !baseUnit) {
    return '—';
  }
  const unit = displayUnit ?? baseUnit;
  if (baseUnit === 'ML') {
    if (unit === 'LITRE' || quantityBase >= 1000) {
      const litres = quantityBase / 1000;
      const numStr = Number.isInteger(litres)
        ? String(litres)
        : litres.toFixed(3).replace(/\.?0+$/, '');
      return `${numStr} L`;
    }
    return `${quantityBase} ml`;
  }
  if (baseUnit === 'GRAM') {
    if (unit === 'KG' || quantityBase >= 1000) {
      const kgs = quantityBase / 1000;
      const numStr = Number.isInteger(kgs)
        ? String(kgs)
        : kgs.toFixed(3).replace(/\.?0+$/, '');
      return `${numStr} kg`;
    }
    return `${quantityBase} g`;
  }
  if (baseUnit === 'PIECE') {
    return `${quantityBase} ${quantityBase === 1 ? 'pc' : 'pcs'}`;
  }
  if (baseUnit === 'PACKET') {
    return `${quantityBase} ${quantityBase === 1 ? 'pkt' : 'pkts'}`;
  }
  return `${quantityBase} ${baseUnit}`;
}

function formatHistoricalRateDisplay(
  line: {
    ratePaise?: number | null;
    pricingQuantityBase?: number | null;
    baseUnit?: ProductBaseUnit | string | null;
  },
  currencyGlyph: string
): string {
  if (line.ratePaise == null || !Number.isFinite(line.ratePaise)) {
    return '—';
  }
  const rateText = formatIndianInrFromPaise(line.ratePaise, currencyGlyph);
  const baseUnit = line.baseUnit;
  const pricingQty = line.pricingQuantityBase;

  if (!baseUnit) return rateText;
  if (baseUnit === 'ML') {
    if (!pricingQty || pricingQty === 1000) return `${rateText}/L`;
    return `${rateText}/${pricingQty} ml`;
  }
  if (baseUnit === 'GRAM') {
    if (!pricingQty || pricingQty === 1000) return `${rateText}/kg`;
    return `${rateText}/${pricingQty} g`;
  }
  if (baseUnit === 'PIECE') {
    if (!pricingQty || pricingQty === 1) return `${rateText}/pc`;
    return `${rateText}/${pricingQty} pcs`;
  }
  if (baseUnit === 'PACKET') {
    if (!pricingQty || pricingQty === 1) return `${rateText}/pkt`;
    return `${rateText}/${pricingQty} pkts`;
  }
  return rateText;
}

export function sanitizePdfFilename(rawName: string): string {
  const cleaned = rawName.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  const base = cleaned || 'invoice';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

export interface GeneratedInvoicePdfResult {
  buffer: Buffer;
  filename: string;
  pageCount: number;
  isLegacyReconstructed: boolean;
}

export async function generateInvoicePdfBuffer(
  shopId: Types.ObjectId | string,
  invoiceId: string
): Promise<GeneratedInvoicePdfResult> {
  // Strictly READ-ONLY: zero mutations to MongoDB collections
  const invoice = await InvoiceModel.findOne({ _id: invoiceId, shopId }).lean();
  if (!invoice) {
    throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
  }

  const [linesRaw, allocations, sourceDeliveriesCountCheck] = await Promise.all([
    InvoiceLineModel.find({ shopId, invoiceId: invoice._id })
      .sort({ lineType: 1, _id: 1 })
      .lean(),
    PaymentAllocationModel.find({
      shopId,
      targetType: ALLOCATION_TARGET_TYPES.INVOICE,
      targetId: invoice._id,
      allocationStatus: ALLOCATION_STATUS.ACTIVE,
    })
      .select('allocatedAmountPaise')
      .lean(),
    invoice.deliveredCalendarDaysCount == null || invoice.deliveredVisitsCount == null
      ? InvoiceDeliverySourceModel.find({ shopId, invoiceId: invoice._id })
          .select('deliveryDate deliveryStopId')
          .lean()
      : Promise.resolve([]),
  ]);

  // Read-only reference numbers for voided/reissued/supplemental invoices
  const [reissuedFromDoc, supplementsDoc, replacementDoc] = await Promise.all([
    invoice.reissuedFromInvoiceId
      ? InvoiceModel.findOne({ _id: invoice.reissuedFromInvoiceId, shopId })
          .select('invoiceNumber')
          .lean()
      : Promise.resolve(null),
    invoice.supplementsInvoiceId
      ? InvoiceModel.findOne({ _id: invoice.supplementsInvoiceId, shopId })
          .select('invoiceNumber')
          .lean()
      : Promise.resolve(null),
    invoice.invoiceStatus === INVOICE_STATUS.VOIDED
      ? InvoiceModel.findOne({ shopId, reissuedFromInvoiceId: invoice._id })
          .select('invoiceNumber invoiceStatus')
          .lean()
      : Promise.resolve(null),
  ]);

  const rawShopSnap = (invoice.shopSnapshot ?? {}) as unknown as Record<string, unknown>;
  const rawCustSnap = (invoice.customerSnapshot ?? {}) as unknown as Record<string, unknown>;

  let isLegacyReconstructed = false;

  const needShopFallback =
    !rawShopSnap.shopName ||
    !rawShopSnap.address ||
    !rawShopSnap.mobile ||
    rawShopSnap.logoUrl === undefined;
  const needCustFallback =
    !rawCustSnap.fullName || !rawCustSnap.customerCode || !rawCustSnap.addressLine1;

  const [currentShopDoc, fallbackCustomer] = await Promise.all([
    ShopModel.findById(shopId).lean(),
    needCustFallback
      ? CustomerModel.findOne({ _id: invoice.customerId, shopId }).lean()
      : Promise.resolve(null),
  ]);
  const fallbackShop = needShopFallback ? currentShopDoc : null;

  if (
    (!rawShopSnap.shopName && fallbackShop) ||
    (!rawCustSnap.fullName && fallbackCustomer)
  ) {
    isLegacyReconstructed = true;
  }

  const fallbackBranding = (fallbackShop?.documentBranding ?? {}) as Record<
    string,
    unknown
  >;
  const hasSnapshotBrandingVersion =
    typeof rawShopSnap.brandingSnapshotVersion === 'number' &&
    rawShopSnap.brandingSnapshotVersion >= 2;
  const useUpdatedPlatformBranding =
    (typeof rawShopSnap.platformBrandingVersion === 'number' &&
      rawShopSnap.platformBrandingVersion >= 2) ||
    (typeof rawShopSnap.brandingSnapshotVersion === 'number' &&
      rawShopSnap.brandingSnapshotVersion >= 3);

  const shopCode = String(rawShopSnap.shopCode ?? fallbackShop?.shopCode ?? '');
  const shopName = String(
    rawShopSnap.shopName ?? fallbackShop?.shopName ?? 'Dairy Shop'
  );
  const displayName = String(
    rawShopSnap.displayName ||
      (!rawShopSnap.shopName ? fallbackBranding.displayName : null) ||
      shopName
  );
  const taglineRaw =
    rawShopSnap.tagline !== undefined
      ? rawShopSnap.tagline
      : !rawShopSnap.shopName
      ? fallbackBranding.tagline
      : null;
  const tagline =
    typeof taglineRaw === 'string' && taglineRaw.trim() ? taglineRaw.trim() : null;

  const fallbackFormattedAddress = formatDefaultShopAddress({
    address: rawShopSnap.address ?? fallbackShop?.address,
    locality: rawShopSnap.locality ?? fallbackShop?.locality,
    city: rawShopSnap.city ?? fallbackShop?.city,
    state: rawShopSnap.state ?? fallbackShop?.state,
    postalCode: rawShopSnap.postalCode ?? fallbackShop?.postalCode,
  });
  const businessAddress = String(
    (typeof rawShopSnap.businessAddress === 'string' &&
    rawShopSnap.businessAddress.trim()
      ? rawShopSnap.businessAddress.trim()
      : !rawShopSnap.shopName &&
        typeof fallbackBranding.businessAddress === 'string' &&
        fallbackBranding.businessAddress.trim()
      ? fallbackBranding.businessAddress.trim()
      : fallbackFormattedAddress) || ''
  );

  const contactMobile = String(
    rawShopSnap.contactMobile ||
      rawShopSnap.mobile ||
      (!rawShopSnap.shopName ? fallbackBranding.contactMobile : null) ||
      fallbackShop?.mobile ||
      ''
  );
  const whatsappNumber =
    (rawShopSnap.whatsappNumber as string | null | undefined) ??
    (!rawShopSnap.shopName ? fallbackShop?.whatsappNumber : null) ??
    null;

  const logoAssetId =
    typeof rawShopSnap.logoAssetId === 'string' && rawShopSnap.logoAssetId.trim()
      ? rawShopSnap.logoAssetId.trim()
      : !rawShopSnap.shopName &&
        typeof fallbackBranding.logoAssetId === 'string' &&
        fallbackBranding.logoAssetId.trim()
      ? fallbackBranding.logoAssetId.trim()
      : null;

  const primaryColor = normalizeHexColor(
    rawShopSnap.primaryColor ??
      (!rawShopSnap.shopName ? fallbackBranding.primaryColor : null),
    DEFAULT_BRAND_PRIMARY_COLOR
  );
  const accentColor = normalizeHexColor(
    rawShopSnap.accentColor ??
      (!rawShopSnap.shopName ? fallbackBranding.accentColor : null),
    DEFAULT_BRAND_ACCENT_COLOR
  );

  const primaryOnColor = getOnColor(primaryColor);
  const primaryText =
    getRelativeLuminance(primaryColor) > 0.36
      ? mixHex(primaryColor, COLORS.slateDark, 0.45)
      : primaryColor;
  const primaryTint = mixHex(primaryColor, COLORS.white, 0.92);
  const primaryBorder = mixHex(primaryColor, COLORS.white, 0.65);

  const termsRaw =
    rawShopSnap.termsAndConditions !== undefined
      ? rawShopSnap.termsAndConditions
      : !rawShopSnap.shopName
      ? fallbackBranding.termsAndConditions
      : null;
  const termsAndConditions =
    typeof termsRaw === 'string' && termsRaw.trim() ? termsRaw.trim() : null;

  const showLogo =
    rawShopSnap.showLogo !== undefined
      ? Boolean(rawShopSnap.showLogo)
      : !rawShopSnap.shopName && fallbackBranding.showLogo !== undefined
      ? Boolean(fallbackBranding.showLogo)
      : true;
  const showCustomerMobileAndAddress =
    rawShopSnap.showCustomerMobileAndAddress !== undefined
      ? Boolean(rawShopSnap.showCustomerMobileAndAddress)
      : !rawShopSnap.shopName &&
        fallbackBranding.showCustomerMobileAndAddress !== undefined
      ? Boolean(fallbackBranding.showCustomerMobileAndAddress)
      : true;
  const showDeliverySummary =
    rawShopSnap.showDeliverySummary !== undefined
      ? Boolean(rawShopSnap.showDeliverySummary)
      : !rawShopSnap.shopName &&
        fallbackBranding.showDeliverySummary !== undefined
      ? Boolean(fallbackBranding.showDeliverySummary)
      : true;
  const showPoweredByDailyDoodh =
    rawShopSnap.showPoweredByDailyDoodh !== undefined
      ? Boolean(rawShopSnap.showPoweredByDailyDoodh)
      : !rawShopSnap.shopName &&
        fallbackBranding.showPoweredByDailyDoodh !== undefined
      ? Boolean(fallbackBranding.showPoweredByDailyDoodh)
      : true;

  const shopInfo = {
    shopCode,
    shopName,
    displayName,
    tagline,
    ownerName: String(rawShopSnap.ownerName ?? fallbackShop?.ownerName ?? ''),
    mobile: contactMobile,
    whatsappNumber,
    email: String(rawShopSnap.email ?? fallbackShop?.email ?? ''),
    address: String(rawShopSnap.address ?? fallbackShop?.address ?? ''),
    businessAddress,
    city: String(rawShopSnap.city ?? fallbackShop?.city ?? ''),
    state: String(rawShopSnap.state ?? fallbackShop?.state ?? ''),
    postalCode: String(rawShopSnap.postalCode ?? fallbackShop?.postalCode ?? ''),
    logoUrl:
      (rawShopSnap.logoUrl as string | null | undefined) ??
      (!rawShopSnap.shopName ? fallbackShop?.logoUrl : null) ??
      null,
    logoAssetId,
    upiId:
      (rawShopSnap.upiId as string | null | undefined) ?? fallbackShop?.upiId ?? null,
    upiDisplayName:
      (rawShopSnap.upiDisplayName as string | null | undefined) ??
      fallbackShop?.upiDisplayName ??
      null,
    bankPaymentInstructions:
      (rawShopSnap.bankPaymentInstructions as string | null | undefined) ??
      fallbackShop?.bankPaymentInstructions ??
      null,
    invoiceFooterNote:
      (rawShopSnap.invoiceFooterNote as string | null | undefined) ??
      (!rawShopSnap.shopName ? fallbackShop?.invoiceFooterNote : null) ??
      null,
    termsAndConditions,
    showPreviousBalanceOnInvoice:
      rawShopSnap.showPreviousBalanceOnInvoice !== undefined
        ? Boolean(rawShopSnap.showPreviousBalanceOnInvoice)
        : fallbackShop?.showPreviousBalanceOnInvoice !== false,
    showPaymentInstructionsOnInvoice:
      rawShopSnap.showPaymentInstructionsOnInvoice !== undefined
        ? Boolean(rawShopSnap.showPaymentInstructionsOnInvoice)
        : fallbackShop?.showPaymentInstructionsOnInvoice !== false,
    showLogo,
    showCustomerMobileAndAddress,
    showDeliverySummary,
    showPoweredByDailyDoodh,
    hasSnapshotBrandingVersion,
    useUpdatedPlatformBranding,
  };

  const customerInfo = {
    customerCode: String(
      rawCustSnap.customerCode ?? fallbackCustomer?.customerCode ?? '—'
    ),
    fullName: String(
      rawCustSnap.fullName ?? fallbackCustomer?.fullName ?? 'Unavailable'
    ),
    mobile: String(rawCustSnap.mobile ?? fallbackCustomer?.mobile ?? ''),
    whatsappNumber:
      (rawCustSnap.whatsappNumber as string | null | undefined) ??
      fallbackCustomer?.whatsappNumber ??
      null,
    addressLine1: String(
      rawCustSnap.addressLine1 ?? fallbackCustomer?.addressLine1 ?? ''
    ),
    locality:
      (rawCustSnap.locality as string | null | undefined) ??
      fallbackCustomer?.locality ??
      null,
    city: String(rawCustSnap.city ?? fallbackCustomer?.city ?? ''),
    state: String(rawCustSnap.state ?? fallbackCustomer?.state ?? ''),
    postalCode:
      (rawCustSnap.postalCode as string | null | undefined) ??
      fallbackCustomer?.postalCode ??
      null,
  };

  // Reconstruct delivery days/visits ONLY from persisted source records if legacy invoice lacks counters
  let deliveredDaysCount: number | null =
    typeof invoice.deliveredCalendarDaysCount === 'number'
      ? invoice.deliveredCalendarDaysCount
      : null;
  let deliveredVisitsCount: number | null =
    typeof invoice.deliveredVisitsCount === 'number'
      ? invoice.deliveredVisitsCount
      : null;
  if (
    (deliveredDaysCount === null || deliveredVisitsCount === null) &&
    sourceDeliveriesCountCheck.length > 0
  ) {
    isLegacyReconstructed = true;
    if (deliveredDaysCount === null) {
      deliveredDaysCount = new Set(
        sourceDeliveriesCountCheck.map((s) => String(s.deliveryDate))
      ).size;
    }
    if (deliveredVisitsCount === null) {
      deliveredVisitsCount = new Set(
        sourceDeliveriesCountCheck.map((s) => String(s.deliveryStopId))
      ).size;
    }
  }

  // Persisted financial totals & snapshots (never recalculate from current product prices!)
  const deliverySubtotalPaise =
    typeof invoice.deliverySubtotalPaise === 'number'
      ? invoice.deliverySubtotalPaise
      : null;
  const additionalChargePaise =
    typeof invoice.additionalChargePaise === 'number'
      ? invoice.additionalChargePaise
      : 0;
  const discountPaise =
    typeof invoice.discountPaise === 'number' ? invoice.discountPaise : 0;
  const invoiceTotalPaise =
    typeof invoice.invoiceTotalPaise === 'number' ? invoice.invoiceTotalPaise : null;

  const invRecord = invoice as unknown as Record<string, unknown>;
  const previousOutstandingAtIssue: number | null =
    typeof invRecord.previousOutstandingSnapshotPaise === 'number'
      ? invRecord.previousOutstandingSnapshotPaise
      : typeof invRecord.previousBalanceSnapshotPaise === 'number'
      ? invRecord.previousBalanceSnapshotPaise
      : null;

  const advanceAppliedAtIssue: number | null =
    typeof invRecord.advanceAppliedPaiseAtIssue === 'number'
      ? invRecord.advanceAppliedPaiseAtIssue
      : null;

  if (
    deliveredDaysCount === null ||
    deliveredVisitsCount === null ||
    previousOutstandingAtIssue === null ||
    advanceAppliedAtIssue === null
  ) {
    isLegacyReconstructed = true;
  }

  const isVoided = invoice.invoiceStatus === INVOICE_STATUS.VOIDED;
  const activeAllocatedPaise = allocations.reduce(
    (sum, al) => sum + Number(al.allocatedAmountPaise ?? 0),
    0
  );
  const currentRemainingPaise =
    isVoided || invoiceTotalPaise === null
      ? 0
      : Math.max(0, invoiceTotalPaise - activeAllocatedPaise);

  const livePaymentStatusLabel = isVoided
    ? 'VOIDED'
    : invoiceTotalPaise === null
    ? 'POSTED'
    : currentRemainingPaise === 0
    ? INVOICE_PAYMENT_STATUS.PAID.replace(/_/g, ' ')
    : activeAllocatedPaise > 0
    ? 'PARTIALLY PAID'
    : 'UNPAID';

  const netBillAtIssuePaise =
    invoiceTotalPaise !== null && advanceAppliedAtIssue !== null
      ? Math.max(0, invoiceTotalPaise - advanceAppliedAtIssue)
      : null;

  const totalPayableAtIssuePaise =
    netBillAtIssuePaise === null
      ? null
      : shopInfo.showPreviousBalanceOnInvoice
      ? previousOutstandingAtIssue !== null
        ? previousOutstandingAtIssue + netBillAtIssuePaise
        : null
      : netBillAtIssuePaise;

  // Separate persisted delivery lines from summary charge/discount lines to avoid double counting
  const deliveryLines = linesRaw.filter(
    (l) =>
      String(l.lineType) === INVOICE_LINE_TYPES.DELIVERY ||
      String(l.lineType) === 'DELIVERY_GROUP'
  );
  const additionalChargeLine = linesRaw.find(
    (l) => String(l.lineType) === INVOICE_LINE_TYPES.ADDITIONAL_CHARGE
  );
  const discountLine = linesRaw.find(
    (l) => String(l.lineType) === INVOICE_LINE_TYPES.DISCOUNT
  );

  // Fonts & persisted tenant-scoped logo (or safe inline/local logo fallback)
  const fontPaths = resolveFontPaths();
  const hasNotoFont = Boolean(fontPaths.regular && fontPaths.bold);
  const currencyGlyph = hasNotoFont ? '₹' : 'Rs. ';

  let logoBuffer: Buffer | null = null;
  if (shopInfo.showLogo) {
    if (shopInfo.logoAssetId) {
      const persistedAsset = await ShopLogoAssetModel.findOne({
        _id: shopInfo.logoAssetId,
        shopId,
      })
        .select('data mimeType')
        .lean();
      logoBuffer = normalizeAssetBuffer(persistedAsset?.data);
    }
    if (!logoBuffer) {
      logoBuffer = resolveSafeLocalOrDataLogo(shopInfo.logoUrl);
    }
  }

  // Phase 7.5: Current authorized shop fixed UPI QR (separate from immutable historical invoice snapshots).
  // Never render payment-request QR codes on voided or fully paid invoices.
  const currentUpiConfig = currentShopDoc
    ? resolveShopUpiSettings(
        currentShopDoc as unknown as Record<string, unknown>,
        shopInfo.displayName
      )
    : null;
  const canRenderCurrentUpiQr = Boolean(
    !isVoided &&
      invoiceTotalPaise !== null &&
      invoiceTotalPaise > 0 &&
      currentRemainingPaise > 0 &&
      currentUpiConfig &&
      currentUpiConfig.enableUpiQr &&
      currentUpiConfig.showUpiQrOnInvoices &&
      currentUpiConfig.isUpiConfigValid &&
      currentUpiConfig.upiPaymentUri
  );
  const currentUpiQrBuffer =
    canRenderCurrentUpiQr && currentUpiConfig?.upiPaymentUri
      ? await generateFixedUpiQrPngBuffer(currentUpiConfig.upiPaymentUri, 260)
      : null;

  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: MARGIN_TOP,
      bottom: 20,
      left: MARGIN_X,
      right: MARGIN_X,
    },
    bufferPages: true,
    info: {
      Title: `${shopInfo.displayName} Invoice ${invoice.invoiceNumber ?? invoice.billingMonth}`,
      Author: shopInfo.displayName,
      Subject: `Monthly Milk Invoice - ${invoice.billingMonth}`,
      Creator: shopInfo.showPoweredByDailyDoodh ? 'DailyDoodh' : shopInfo.displayName,
    },
  });

  if (fontPaths.regular && fontPaths.bold) {
    doc.registerFont('Body', fontPaths.regular);
    doc.registerFont('BodyBold', fontPaths.bold);
  } else {
    doc.registerFont('Body', 'Helvetica');
    doc.registerFont('BodyBold', 'Helvetica-Bold');
  }

  const chunks: Buffer[] = [];
  const pdfBufferPromise = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const formatMoney = (paise: number) => formatIndianInrFromPaise(paise, currencyGlyph);
  const invoiceNumberDisplay = invoice.invoiceNumber ?? `Legacy (${String(invoice._id).slice(-6)})`;

  // Top primary brand accent strip
  doc.rect(0, 0, PAGE_WIDTH, 6).fill(primaryColor);

  let y = MARGIN_TOP;

  // Header Left: Existing Persisted Logo OR Shop Monogram + Shop Details
  const leftX = MARGIN_X;
  let shopTextX = leftX;
  const shopTextWidth = shopInfo.showLogo ? 255 : 305;
  if (shopInfo.showLogo) {
    if (logoBuffer) {
      try {
        doc.image(logoBuffer, leftX, y, { fit: [44, 44], align: 'center', valign: 'center' });
        shopTextX = leftX + 54;
      } catch {
        doc.roundedRect(leftX, y, 42, 42, 8).fill(primaryColor);
        doc
          .font('BodyBold')
          .fontSize(14)
          .fillColor(primaryOnColor)
          .text(getShopInitials(shopInfo.displayName), leftX, y + 13, {
            width: 42,
            align: 'center',
          });
        shopTextX = leftX + 52;
      }
    } else {
      doc.roundedRect(leftX, y, 42, 42, 8).fill(primaryColor);
      doc
        .font('BodyBold')
        .fontSize(14)
        .fillColor(primaryOnColor)
        .text(getShopInitials(shopInfo.displayName), leftX, y + 13, {
          width: 42,
          align: 'center',
        });
      shopTextX = leftX + 52;
    }
  }

  doc
    .font('BodyBold')
    .fontSize(15)
    .fillColor(accentColor)
    .text(shopInfo.displayName, shopTextX, y, { width: shopTextWidth });
  let leftCurY = doc.y;

  if (shopInfo.tagline) {
    doc
      .font('BodyBold')
      .fontSize(8.5)
      .fillColor(primaryText)
      .text(shopInfo.tagline, shopTextX, leftCurY + 1, { width: shopTextWidth });
    leftCurY = doc.y;
  }

  if (shopInfo.businessAddress) {
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(COLORS.slateText)
      .text(shopInfo.businessAddress, shopTextX, leftCurY + 2, {
        width: shopTextWidth,
      });
    leftCurY = doc.y;
  }

  const normalizedMob = shopInfo.mobile.replace(/\D/g, '');
  const normalizedWa = (shopInfo.whatsappNumber ?? '').replace(/\D/g, '');
  const shopContactLine = [
    shopInfo.mobile ? `Mob: ${formatMobileDisplay(shopInfo.mobile)}` : null,
    shopInfo.whatsappNumber && normalizedWa !== normalizedMob
      ? `WhatsApp: ${formatMobileDisplay(shopInfo.whatsappNumber)}`
      : null,
    shopInfo.email || null,
  ]
    .filter(Boolean)
    .join(' · ');
  if (shopContactLine) {
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(COLORS.slateMuted)
      .text(shopContactLine, shopTextX, leftCurY + 2, { width: shopTextWidth });
    leftCurY = doc.y;
  }
  const headerLeftBottom = Math.max(shopInfo.showLogo ? y + 46 : y + 20, leftCurY);

  // Header Right: Optional DailyDoodh Branding + Invoice Metadata
  const rightBoxX = MARGIN_X + 320;
  const rightBoxW = CONTENT_WIDTH - 320;
  let rightOffsetY = 0;

  if (shopInfo.showPoweredByDailyDoodh) {
    rightOffsetY = drawDailyDoodhPlatformHeaderBadge(doc, {
      rightBoxX,
      rightBoxW,
      y,
      primaryColor,
      primaryText,
      useUpdatedPlatformBranding: shopInfo.useUpdatedPlatformBranding,
    });
  }

  const billHeading =
    invoice.invoiceType === INVOICE_TYPES.SUPPLEMENTAL
      ? 'SUPPLEMENTAL MILK INVOICE'
      : 'MONTHLY MILK INVOICE';
  doc
    .font('BodyBold')
    .fontSize(10)
    .fillColor(primaryText)
    .text(billHeading, rightBoxX, y + rightOffsetY, {
      width: rightBoxW,
      align: 'right',
    });

  doc
    .font('BodyBold')
    .fontSize(13)
    .fillColor(accentColor)
    .text(invoiceNumberDisplay, rightBoxX, y + rightOffsetY + 14, {
      width: rightBoxW,
      align: 'right',
    });

  doc
    .font('Body')
    .fontSize(8.5)
    .fillColor(COLORS.slateText)
    .text(
      `Billing Month: ${formatBillingMonthLabel(invoice.billingMonth)}`,
      rightBoxX,
      y + rightOffsetY + 32,
      {
        width: rightBoxW,
        align: 'right',
      }
    )
    .text(
      `Issue: ${formatBusinessDateDisplay(invoice.issueDate)}   ·   Due: ${formatBusinessDateDisplay(invoice.dueDate)}`,
      rightBoxX,
      y + rightOffsetY + 44,
      { width: rightBoxW, align: 'right' }
    );

  const statusColor = isVoided
    ? COLORS.red
    : livePaymentStatusLabel === 'PAID'
    ? COLORS.emerald
    : primaryText;
  doc
    .font('BodyBold')
    .fontSize(8.5)
    .fillColor(statusColor)
    .text(`Status: ${livePaymentStatusLabel}`, rightBoxX, y + rightOffsetY + 57, {
      width: rightBoxW,
      align: 'right',
    });

  y = Math.max(headerLeftBottom, y + rightOffsetY + 71) + 10;

  doc
    .moveTo(MARGIN_X, y)
    .lineTo(MARGIN_X + CONTENT_WIDTH, y)
    .lineWidth(1)
    .strokeColor(COLORS.borderLight)
    .stroke();
  y += 10;

  // Status / Void / Replacement / Supplemental / Legacy Banners
  if (isVoided) {
    const voidParts = [
      `VOIDED INVOICE`,
      invoice.voidReason ? `Reason: ${invoice.voidReason}` : null,
      invoice.voidedAt
        ? `Voided on ${formatBusinessDateDisplay(new Date(invoice.voidedAt).toISOString().slice(0, 10))}`
        : null,
      replacementDoc?.invoiceNumber
        ? `Replaced by: ${replacementDoc.invoiceNumber}`
        : null,
    ].filter(Boolean);
    const text = voidParts.join(' · ');
    const h = doc.font('BodyBold').fontSize(8.5).heightOfString(text, { width: CONTENT_WIDTH - 20 }) + 12;
    doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, h, 5).fillAndStroke(COLORS.redTint, COLORS.redBorder);
    doc.font('BodyBold').fontSize(8.5).fillColor(COLORS.red).text(text, MARGIN_X + 10, y + 6, {
      width: CONTENT_WIDTH - 20,
    });
    y += h + 8;
  }

  if (reissuedFromDoc?.invoiceNumber || supplementsDoc?.invoiceNumber) {
    const refParts = [
      reissuedFromDoc?.invoiceNumber
        ? `Replacement invoice for voided bill ${reissuedFromDoc.invoiceNumber}`
        : null,
      supplementsDoc?.invoiceNumber
        ? `Supplemental invoice linked to ${supplementsDoc.invoiceNumber}`
        : null,
    ].filter(Boolean);
    const refText = refParts.join(' · ');
    const h = doc.font('BodyBold').fontSize(8.5).heightOfString(refText, { width: CONTENT_WIDTH - 20 }) + 12;
    doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, h, 5).fillAndStroke(primaryTint, primaryBorder);
    doc.font('BodyBold').fontSize(8.5).fillColor(primaryText).text(refText, MARGIN_X + 10, y + 6, {
      width: CONTENT_WIDTH - 20,
    });
    y += h + 8;
  }

  if (isLegacyReconstructed) {
    const legacyText =
      'Legacy Reconstructed Document & Branding: Missing historical shop/branding, customer snapshot, or counter metadata was reconstructed from persisted records without recalculating amounts.';
    const h =
      doc.font('Body').fontSize(8).heightOfString(legacyText, { width: CONTENT_WIDTH - 20 }) + 10;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, h, 5)
      .fillAndStroke(COLORS.amberTint, COLORS.amberBorder);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(COLORS.amber)
      .text(legacyText, MARGIN_X + 10, y + 5, { width: CONTENT_WIDTH - 20 });
    y += h + 8;
  }

  // Two-column Info Cards: Billed To & Optional Delivery Summary
  const cardGap = 14;
  const colW = shopInfo.showDeliverySummary
    ? (CONTENT_WIDTH - cardGap) / 2
    : CONTENT_WIDTH;
  const custAddrParts = [
    customerInfo.addressLine1,
    customerInfo.locality,
    [customerInfo.city, customerInfo.state, customerInfo.postalCode]
      .filter(Boolean)
      .join(', '),
  ].filter(Boolean);

  const custAddressStr = custAddrParts.join(', ') || 'Address unavailable';
  const periodEndDisplay = invoice.periodEndDateExclusive
    ? formatBusinessDateDisplay(
        new Date(
          new Date(`${invoice.periodEndDateExclusive}T00:00:00Z`).getTime() - 86400_000
        )
          .toISOString()
          .slice(0, 10)
      )
    : 'Unavailable';

  const deliveryDaysStr =
    deliveredDaysCount !== null ? `${deliveredDaysCount} day(s)` : 'Unavailable';
  const deliveryVisitsStr =
    deliveredVisitsCount !== null ? `${deliveredVisitsCount} visit(s)` : 'Unavailable';
  const sourceItemsStr =
    typeof invoice.sourceDeliveryItemCount === 'number'
      ? `${invoice.sourceDeliveryItemCount} item(s)`
      : 'Unavailable';

  const leftCardTextH = shopInfo.showCustomerMobileAndAddress
    ? 14 +
      15 +
      12 +
      doc.font('Body').fontSize(8.5).heightOfString(custAddressStr, { width: colW - 20 }) +
      16
    : 52;
  const rightCardTextH = shopInfo.showDeliverySummary ? 14 + 4 * 13 + 12 : 0;
  const cardH = Math.max(leftCardTextH, rightCardTextH, shopInfo.showDeliverySummary ? 76 : 54);

  // Left card: Billed To (presentation toggle only hides mobile & address; never hides customer name or code)
  doc.roundedRect(MARGIN_X, y, colW, cardH, 6).fillAndStroke(COLORS.stripe, COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('BILLED TO', MARGIN_X + 10, y + 8);
  doc
    .font('BodyBold')
    .fontSize(10.5)
    .fillColor(accentColor)
    .text(customerInfo.fullName, MARGIN_X + 10, y + 20, { width: colW - 20 });

  if (shopInfo.showCustomerMobileAndAddress) {
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(COLORS.slateText)
      .text(
        `Code: ${customerInfo.customerCode}  ·  Mob: ${formatMobileDisplay(customerInfo.mobile)}`,
        MARGIN_X + 10,
        doc.y + 1,
        { width: colW - 20 }
      )
      .text(custAddressStr, MARGIN_X + 10, doc.y + 2, { width: colW - 20 });
  } else {
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(COLORS.slateText)
      .text(
        `Customer Code: ${customerInfo.customerCode}  ·  Billing Period: ${formatBusinessDateDisplay(
          invoice.periodStartDate
        )} – ${periodEndDisplay}`,
        MARGIN_X + 10,
        doc.y + 2,
        { width: colW - 20 }
      );
  }

  // Right card: Delivery Summary (optional presentation section)
  if (shopInfo.showDeliverySummary) {
    const rightCardX = MARGIN_X + colW + cardGap;
    doc
      .roundedRect(rightCardX, y, colW, cardH, 6)
      .fillAndStroke(COLORS.stripe, COLORS.borderLight);
    doc
      .font('BodyBold')
      .fontSize(7.5)
      .fillColor(primaryText)
      .text('BILLING & DELIVERY SUMMARY', rightCardX + 10, y + 8);

    const summaryRows: Array<[string, string]> = [
      [
        'Billing Period:',
        `${formatBusinessDateDisplay(invoice.periodStartDate)} – ${periodEndDisplay}`,
      ],
      ['Delivered Calendar Days:', deliveryDaysStr],
      ['Delivery Visits:', deliveryVisitsStr],
      ['Billed Delivery Items:', sourceItemsStr],
    ];
    let sy = y + 22;
    for (const [lbl, val] of summaryRows) {
      doc.font('Body').fontSize(8.5).fillColor(COLORS.slateMuted).text(lbl, rightCardX + 10, sy, {
        width: 118,
      });
      doc
        .font('BodyBold')
        .fontSize(8.5)
        .fillColor(accentColor)
        .text(val, rightCardX + 128, sy, { width: colW - 138, align: 'right' });
      sy += 13;
    }
  }

  y += cardH + 14;

  // Table Geometry & Helpers (for multi-page repeating headers)
  const colWidths = {
    idx: 26,
    desc: 215,
    qty: 86,
    rate: 92,
    amount: CONTENT_WIDTH - (26 + 215 + 86 + 92), // 96.28
  };
  const colX = {
    idx: MARGIN_X,
    desc: MARGIN_X + colWidths.idx,
    qty: MARGIN_X + colWidths.idx + colWidths.desc,
    rate: MARGIN_X + colWidths.idx + colWidths.desc + colWidths.qty,
    amount: MARGIN_X + colWidths.idx + colWidths.desc + colWidths.qty + colWidths.rate,
  };

  const drawContinuationPageHeader = () => {
    doc.rect(0, 0, PAGE_WIDTH, 5).fill(primaryColor);
    doc
      .font('BodyBold')
      .fontSize(9.5)
      .fillColor(accentColor)
      .text(shopInfo.displayName, MARGIN_X, 20, { width: 260 });
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(COLORS.slateMuted)
      .text(
        `Invoice: ${invoiceNumberDisplay}  ·  ${customerInfo.fullName} (${customerInfo.customerCode})  ·  ${invoice.billingMonth}`,
        MARGIN_X,
        21,
        { width: CONTENT_WIDTH, align: 'right' }
      );
    doc
      .moveTo(MARGIN_X, 38)
      .lineTo(MARGIN_X + CONTENT_WIDTH, 38)
      .lineWidth(0.75)
      .strokeColor(COLORS.borderLight)
      .stroke();
    y = 48;
  };

  const drawTableHeader = () => {
    const headerH = 24;
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, headerH).fill(primaryColor);
    doc.font('BodyBold').fontSize(8.5).fillColor(primaryOnColor);
    doc.text('#', colX.idx + 6, y + 7, { width: colWidths.idx - 8 });
    doc.text('Product / Description', colX.desc + 4, y + 7, { width: colWidths.desc - 8 });
    doc.text('Delivered Qty', colX.qty, y + 7, {
      width: colWidths.qty - 6,
      align: 'right',
    });
    doc.text('Historical Rate', colX.rate, y + 7, {
      width: colWidths.rate - 6,
      align: 'right',
    });
    doc.text('Amount', colX.amount, y + 7, {
      width: colWidths.amount - 8,
      align: 'right',
    });
    y += headerH;
  };

  const ensureSpace = (neededHeight: number, repeatTableHeader = false) => {
    if (y + neededHeight > PAGE_CONTENT_BOTTOM) {
      doc.addPage();
      drawContinuationPageHeader();
      if (repeatTableHeader) {
        drawTableHeader();
      }
    }
  };

  // Draw Table Header on Page 1
  drawTableHeader();

  if (deliveryLines.length === 0) {
    const emptyH = 28;
    doc
      .rect(MARGIN_X, y, CONTENT_WIDTH, emptyH)
      .fillAndStroke(COLORS.white, COLORS.borderLight);
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(COLORS.slateMuted)
      .text(
        'No itemized product delivery lines persisted on this invoice record.',
        MARGIN_X + 10,
        y + 9,
        { width: CONTENT_WIDTH - 20 }
      );
    y += emptyH;
  } else {
    deliveryLines.forEach((line, index) => {
      const title = String(line.productNameSnapshot || line.description || 'Item');
      const subParts: string[] = [];
      if (line.pricingModeSnapshot === 'CUSTOMER_FIXED_RATE') {
        subParts.push('Customer Fixed Rate');
      }
      if (
        typeof line.deliveredOccurrenceCount === 'number' &&
        line.deliveredOccurrenceCount > 0
      ) {
        subParts.push(
          `${line.deliveredOccurrenceCount} ${
            line.deliveredOccurrenceCount === 1 ? 'delivery' : 'deliveries'
          }`
        );
      }
      const subtitle = subParts.join(' · ');

      const titleH = doc
        .font('BodyBold')
        .fontSize(8.8)
        .heightOfString(title, { width: colWidths.desc - 10 });
      const subH = subtitle
        ? doc
            .font('Body')
            .fontSize(7.5)
            .heightOfString(subtitle, { width: colWidths.desc - 10 }) + 2
        : 0;
      const rowH = Math.max(26, titleH + subH + 11);

      ensureSpace(rowH, true);

      const bg = index % 2 === 1 ? COLORS.stripe : COLORS.white;
      doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH).fill(bg);
      doc
        .moveTo(MARGIN_X, y + rowH)
        .lineTo(MARGIN_X + CONTENT_WIDTH, y + rowH)
        .lineWidth(0.5)
        .strokeColor(COLORS.borderLight)
        .stroke();

      doc
        .font('Body')
        .fontSize(8.5)
        .fillColor(COLORS.slateMuted)
        .text(String(index + 1), colX.idx + 6, y + 6, { width: colWidths.idx - 8 });

      doc
        .font('BodyBold')
        .fontSize(8.8)
        .fillColor(COLORS.slateDark)
        .text(title, colX.desc + 4, y + 6, { width: colWidths.desc - 10 });

      if (subtitle) {
        doc
          .font('Body')
          .fontSize(7.5)
          .fillColor(COLORS.slateMuted)
          .text(subtitle, colX.desc + 4, y + 6 + titleH + 1, {
            width: colWidths.desc - 10,
          });
      }

      const qtyText = formatQuantityDisplay(
        line.quantityBase,
        line.baseUnit,
        line.displayUnit
      );
      const rateText = formatHistoricalRateDisplay(line, currencyGlyph);
      const amtText = formatMoney(Number(line.lineAmountPaise ?? 0));

      doc
        .font('Body')
        .fontSize(8.5)
        .fillColor(COLORS.slateText)
        .text(qtyText, colX.qty, y + 6, {
          width: colWidths.qty - 6,
          align: 'right',
        });

      doc
        .font('Body')
        .fontSize(8.5)
        .fillColor(COLORS.slateText)
        .text(rateText, colX.rate, y + 6, {
          width: colWidths.rate - 6,
          align: 'right',
        });

      doc
        .font('BodyBold')
        .fontSize(8.8)
        .fillColor(COLORS.slateDark)
        .text(amtText, colX.amount, y + 6, {
          width: colWidths.amount - 8,
          align: 'right',
        });

      y += rowH;
    });
  }

  y += 14;

  const leftNoteW = 232;
  const rightSumX = MARGIN_X + leftNoteW + 16;
  const rightSumW = CONTENT_WIDTH - leftNoteW - 16;

  // Financial Summary & Payment Instructions Block (keep together cleanly)
  const summaryLinesCount =
    5 +
    (additionalChargePaise > 0 ? 1 : 0) +
    (discountPaise > 0 ? 1 : 0) +
    (shopInfo.showPreviousBalanceOnInvoice ? 2 : 1) +
    2; // current payment status section
  let estimatedLeftHeight = 36;
  const qrBoxSize = 58;
  const qrTextWidth = leftNoteW - 82;
  let estimatedQrBoxHeight = 0;

  if (currentUpiQrBuffer && currentUpiConfig && currentUpiConfig.upiId) {
    const payeeTextH = doc
      .font('BodyBold')
      .fontSize(7.8)
      .heightOfString(`Payee: ${currentUpiConfig.effectivePayeeName}`, {
        width: qrTextWidth,
      });
    const upiTextH = doc
      .font('BodyBold')
      .fontSize(7.6)
      .heightOfString(`UPI ID: ${currentUpiConfig.upiId}`, {
        width: qrTextWidth,
      });
    const manualTextH = doc
      .font('Body')
      .fontSize(7.2)
      .heightOfString('Enter payable amount manually', {
        width: qrTextWidth,
      });
    const instrTextH = currentUpiConfig.bankPaymentInstructions
      ? doc
          .font('Body')
          .fontSize(7)
          .heightOfString(currentUpiConfig.bankPaymentInstructions, {
            width: qrTextWidth,
          }) + 3
      : 0;
    const rightColH = payeeTextH + 2 + upiTextH + 2 + manualTextH + instrTextH;
    estimatedQrBoxHeight = 26 + Math.max(qrBoxSize, rightColH) + 20;
    estimatedLeftHeight += estimatedQrBoxHeight + 8;
  } else if (
    !isVoided &&
    currentRemainingPaise > 0 &&
    shopInfo.showPaymentInstructionsOnInvoice &&
    (shopInfo.upiId || shopInfo.bankPaymentInstructions)
  ) {
    estimatedLeftHeight += 28;
    if (shopInfo.bankPaymentInstructions) {
      estimatedLeftHeight +=
        doc.font('Body').fontSize(8).heightOfString(shopInfo.bankPaymentInstructions, {
          width: leftNoteW,
        }) + 8;
    }
  }
  if (invoice.notes) {
    estimatedLeftHeight +=
      doc.font('Body').fontSize(8).heightOfString(String(invoice.notes), {
        width: leftNoteW,
      }) + 18;
  }
  if (shopInfo.termsAndConditions) {
    estimatedLeftHeight +=
      doc.font('Body').fontSize(7.8).heightOfString(shopInfo.termsAndConditions, {
        width: leftNoteW,
      }) + 18;
  }
  if (shopInfo.invoiceFooterNote) {
    estimatedLeftHeight +=
      doc.font('Body').fontSize(8).heightOfString(shopInfo.invoiceFooterNote, {
        width: leftNoteW,
      }) + 6;
  }

  const estimatedSummaryHeight = Math.max(
    170,
    summaryLinesCount * 15 + 48,
    estimatedLeftHeight
  );
  ensureSpace(estimatedSummaryHeight, false);

  const summaryStartY = y;

  // Left: Current Shop UPI Scan & Pay (if eligible), Payment Instructions, Bill Notes, Terms & Thank-you
  let ly = summaryStartY;
  if (currentUpiQrBuffer && currentUpiConfig && currentUpiConfig.upiId) {
    const qrBoxTop = ly;
    doc
      .roundedRect(MARGIN_X, qrBoxTop, leftNoteW, estimatedQrBoxHeight, 5)
      .fillAndStroke(primaryTint, primaryBorder);

    doc
      .font('BodyBold')
      .fontSize(7.8)
      .fillColor(primaryText)
      .text('SCAN & PAY · CURRENT PAYMENT DETAILS', MARGIN_X + 8, qrBoxTop + 7, {
        width: leftNoteW - 16,
      });

    const qrContentTop = qrBoxTop + 21;
    doc.image(currentUpiQrBuffer, MARGIN_X + 8, qrContentTop, {
      width: qrBoxSize,
      height: qrBoxSize,
    });

    const qrTextX = MARGIN_X + 74;
    let ty = qrContentTop;
    doc
      .font('BodyBold')
      .fontSize(7.8)
      .fillColor(accentColor)
      .text(`Payee: ${currentUpiConfig.effectivePayeeName}`, qrTextX, ty, {
        width: qrTextWidth,
      });
    ty = doc.y + 2;

    doc
      .font('BodyBold')
      .fontSize(7.6)
      .fillColor(primaryText)
      .text(`UPI ID: ${currentUpiConfig.upiId}`, qrTextX, ty, {
        width: qrTextWidth,
      });
    ty = doc.y + 2;

    doc
      .font('Body')
      .fontSize(7.2)
      .fillColor(COLORS.slateText)
      .text('Enter payable amount manually', qrTextX, ty, {
        width: qrTextWidth,
      });
    ty = doc.y + 2;

    if (currentUpiConfig.bankPaymentInstructions) {
      doc
        .font('Body')
        .fontSize(7)
        .fillColor(COLORS.slateMuted)
        .text(currentUpiConfig.bankPaymentInstructions, qrTextX, ty, {
          width: qrTextWidth,
        });
    }

    doc
      .font('Body')
      .fontSize(6.8)
      .fillColor(COLORS.slateMuted)
      .text(
        'Current shop UPI info (not part of historical invoice amounts).',
        MARGIN_X + 8,
        qrBoxTop + estimatedQrBoxHeight - 13,
        { width: leftNoteW - 16 }
      );

    ly = qrBoxTop + estimatedQrBoxHeight + 8;
  } else if (
    !isVoided &&
    currentRemainingPaise > 0 &&
    shopInfo.showPaymentInstructionsOnInvoice &&
    (shopInfo.upiId || shopInfo.bankPaymentInstructions)
  ) {
    doc
      .font('BodyBold')
      .fontSize(8.5)
      .fillColor(primaryText)
      .text('PAYMENT INSTRUCTIONS', MARGIN_X, ly, { width: leftNoteW });
    ly = doc.y + 3;

    if (shopInfo.upiId) {
      const upiLine = `UPI ID: ${shopInfo.upiId}${
        shopInfo.upiDisplayName ? ` (${shopInfo.upiDisplayName})` : ''
      }`;
      doc.font('BodyBold').fontSize(8.5).fillColor(accentColor).text(upiLine, MARGIN_X, ly, {
        width: leftNoteW,
      });
      ly = doc.y + 3;
    }

    if (shopInfo.bankPaymentInstructions) {
      doc
        .font('Body')
        .fontSize(8)
        .fillColor(COLORS.slateText)
        .text(shopInfo.bankPaymentInstructions, MARGIN_X, ly, { width: leftNoteW });
      ly = doc.y + 6;
    }
  }

  if (invoice.notes) {
    doc
      .font('BodyBold')
      .fontSize(8)
      .fillColor(COLORS.slateMuted)
      .text('BILL NOTES', MARGIN_X, ly, { width: leftNoteW });
    ly = doc.y + 2;
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(COLORS.slateText)
      .text(String(invoice.notes), MARGIN_X, ly, { width: leftNoteW });
    ly = doc.y + 6;
  }

  if (shopInfo.termsAndConditions) {
    doc
      .font('BodyBold')
      .fontSize(8)
      .fillColor(primaryText)
      .text('TERMS & CONDITIONS', MARGIN_X, ly, { width: leftNoteW });
    ly = doc.y + 2;
    doc
      .font('Body')
      .fontSize(7.8)
      .fillColor(COLORS.slateText)
      .text(shopInfo.termsAndConditions, MARGIN_X, ly, { width: leftNoteW });
    ly = doc.y + 6;
  }

  doc
    .font('BodyBold')
    .fontSize(8.5)
    .fillColor(primaryText)
    .text(`Thank you for choosing ${shopInfo.displayName}!`, MARGIN_X, ly + 2, {
      width: leftNoteW,
    });
  ly = doc.y + 2;
  if (shopInfo.invoiceFooterNote) {
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(COLORS.slateMuted)
      .text(shopInfo.invoiceFooterNote, MARGIN_X, ly, { width: leftNoteW });
  }

  // Right: Financial Summary Box
  const sumRows: Array<{
    label: string;
    value: string;
    bold?: boolean;
    color?: string;
    dividerBefore?: boolean;
    fontSize?: number;
  }> = [
    {
      label: 'Delivery Subtotal',
      value:
        deliverySubtotalPaise !== null
          ? formatMoney(deliverySubtotalPaise)
          : 'Unavailable',
    },
  ];

  if (additionalChargePaise > 0) {
    const label = additionalChargeLine?.description
      ? `Additional Charge (${additionalChargeLine.description})`
      : 'Additional Charge';
    sumRows.push({
      label,
      value: `+${formatMoney(additionalChargePaise)}`,
    });
  }

  if (discountPaise > 0) {
    const label = discountLine?.description
      ? `Discount (${discountLine.description})`
      : 'Discount';
    sumRows.push({
      label,
      value: `-${formatMoney(discountPaise)}`,
      color: COLORS.emerald,
    });
  }

  sumRows.push({
    label: 'Original Invoice Total',
    value: invoiceTotalPaise !== null ? formatMoney(invoiceTotalPaise) : 'Unavailable',
    bold: true,
    color: accentColor,
    dividerBefore: true,
    fontSize: 9.5,
  });

  sumRows.push({
    label: 'Advance Applied at Issue',
    value:
      advanceAppliedAtIssue !== null
        ? advanceAppliedAtIssue > 0
          ? `-${formatMoney(advanceAppliedAtIssue)}`
          : formatMoney(0)
        : 'Unavailable',
    color:
      advanceAppliedAtIssue !== null && advanceAppliedAtIssue > 0
        ? COLORS.emerald
        : COLORS.slateText,
    dividerBefore: true,
  });

  if (shopInfo.showPreviousBalanceOnInvoice) {
    sumRows.push({
      label: 'Previous Unpaid Dues (at Issue)',
      value:
        previousOutstandingAtIssue !== null
          ? formatMoney(previousOutstandingAtIssue)
          : 'Unavailable',
    });
  }

  sumRows.push({
    label: shopInfo.showPreviousBalanceOnInvoice
      ? 'Total Payable at Issue'
      : 'Net Payable at Issue (This Bill)',
    value:
      totalPayableAtIssuePaise !== null
        ? formatMoney(totalPayableAtIssuePaise)
        : 'Unavailable',
    bold: true,
    color: primaryText,
    dividerBefore: true,
    fontSize: 9.5,
  });

  sumRows.push({
    label: 'Paid / Allocated on This Bill (Live)',
    value: formatMoney(activeAllocatedPaise),
    dividerBefore: true,
    color: COLORS.slateMuted,
  });

  sumRows.push({
    label: 'Current Remaining on This Bill',
    value: isVoided
      ? `${formatMoney(0)} (Voided)`
      : invoiceTotalPaise !== null
      ? formatMoney(currentRemainingPaise)
      : 'Unavailable',
    bold: true,
    color: isVoided ? COLORS.red : accentColor,
  });

  // Compute exact box height
  const boxTopY = summaryStartY;
  let ry = boxTopY + 12;
  const labelW = rightSumW - 108;
  const valW = 90;

  let measuredHeight = 14;
  for (const r of sumRows) {
    if (r.dividerBefore) measuredHeight += 7;
    const h = doc
      .font(r.bold ? 'BodyBold' : 'Body')
      .fontSize(r.fontSize ?? 8.4)
      .heightOfString(r.label, { width: labelW });
    measuredHeight += Math.max(13, h + 3);
  }
  measuredHeight += 8;

  doc
    .roundedRect(rightSumX, boxTopY, rightSumW, measuredHeight, 6)
    .fillAndStroke(COLORS.stripe, COLORS.border);
  doc.rect(rightSumX, boxTopY, rightSumW, 3).fill(primaryColor);

  for (const r of sumRows) {
    if (r.dividerBefore) {
      ry += 2;
      doc
        .moveTo(rightSumX + 10, ry)
        .lineTo(rightSumX + rightSumW - 10, ry)
        .lineWidth(0.6)
        .strokeColor(COLORS.border)
        .stroke();
      ry += 5;
    }
    const fontName = r.bold ? 'BodyBold' : 'Body';
    const fsSize = r.fontSize ?? 8.4;
    const textColor = r.color ?? COLORS.slateText;
    const labelH = doc.font(fontName).fontSize(fsSize).heightOfString(r.label, { width: labelW });

    doc.font(fontName).fontSize(fsSize).fillColor(textColor).text(r.label, rightSumX + 10, ry, {
      width: labelW,
    });
    doc
      .font(fontName)
      .fontSize(fsSize)
      .fillColor(textColor)
      .text(r.value, rightSumX + rightSumW - valW - 10, ry, {
        width: valW,
        align: 'right',
      });
    ry += Math.max(13, labelH + 3);
  }

  // Post-pass over buffered pages: VOID watermark + page numbers + optional DailyDoodh footer
  const pageRange = doc.bufferedPageRange();
  const useUpdatedBrandFooter = Boolean(
    shopInfo.showPoweredByDailyDoodh && shopInfo.useUpdatedPlatformBranding
  );
  const footerLeftText = shopInfo.showPoweredByDailyDoodh
    ? useUpdatedBrandFooter
      ? `Thank you for your business!  ·  Powered by ${PLATFORM_BRAND_NAME} — ${PLATFORM_BRAND_TAGLINE}`
      : `Thank you for your business!  ·  Powered by ${PLATFORM_BRAND_NAME}`
    : 'Thank you for your business!';
  const footerIconBuf = useUpdatedBrandFooter
    ? loadDailyDoodhPlatformIconBuffer()
    : null;

  for (let idx = 0; idx < pageRange.count; idx += 1) {
    doc.switchToPage(pageRange.start + idx);

    if (isVoided) {
      doc.save();
      doc.translate(PAGE_WIDTH / 2, PAGE_HEIGHT / 2);
      doc.rotate(-35);
      doc
        .font('BodyBold')
        .fontSize(96)
        .fillColor(COLORS.red)
        .fillOpacity(0.12)
        .text('VOID', -160, -48, { width: 320, align: 'center' });
      doc.restore();
    }

    doc
      .moveTo(MARGIN_X, FOOTER_Y - 6)
      .lineTo(MARGIN_X + CONTENT_WIDTH, FOOTER_Y - 6)
      .lineWidth(0.6)
      .strokeColor(COLORS.borderLight)
      .stroke();

    let footerTextX = MARGIN_X;
    if (footerIconBuf) {
      try {
        doc.image(footerIconBuf, MARGIN_X, FOOTER_Y - 1, {
          fit: [10, 10],
          align: 'center',
          valign: 'center',
        });
        footerTextX = MARGIN_X + 14;
      } catch {
        footerTextX = MARGIN_X;
      }
    }

    doc
      .font('Body')
      .fontSize(7.6)
      .fillColor(
        useUpdatedBrandFooter ? PLATFORM_BRAND_COLORS.navy : COLORS.slateMuted
      )
      .text(footerLeftText, footerTextX, FOOTER_Y, {
        width: CONTENT_WIDTH - 90 - (footerTextX - MARGIN_X),
        lineBreak: false,
      });

    doc
      .font('BodyBold')
      .fontSize(7.8)
      .fillColor(COLORS.slateMuted)
      .text(
        `Page ${idx + 1} of ${pageRange.count}`,
        MARGIN_X + CONTENT_WIDTH - 90,
        FOOTER_Y,
        { width: 90, align: 'right', lineBreak: false }
      );
  }

  doc.end();
  const buffer = await pdfBufferPromise;

  const safeInvTag = invoice.invoiceNumber ?? String(invoice._id).slice(-6);
  const filename = sanitizePdfFilename(`DailyDoodh-${safeInvTag}-${invoice.billingMonth}.pdf`);

  return {
    buffer,
    filename,
    pageCount: pageRange.count,
    isLegacyReconstructed,
  };
}
