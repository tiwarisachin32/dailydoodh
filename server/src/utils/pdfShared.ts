import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Types } from 'mongoose';
import { CustomerModel } from '../models/Customer.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopLogoAssetModel } from '../models/ShopLogoAsset.ts';
import {
  DEFAULT_BRAND_ACCENT_COLOR,
  DEFAULT_BRAND_PRIMARY_COLOR,
  formatDefaultShopAddress,
  getShopInitials,
  normalizeAssetBuffer,
  normalizeHexColor,
} from '../services/documentBrandingService.ts';

export const PAGE_WIDTH = 595.28; // A4 portrait width in pt
export const PAGE_HEIGHT = 841.89; // A4 portrait height in pt
export const MARGIN_X = 40;
export const MARGIN_TOP = 36;
export const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 515.28 pt
export const PAGE_CONTENT_BOTTOM = 772;
export const FOOTER_Y = 796;

export const PDF_COLORS = {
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

export const PLATFORM_BRAND_COLORS = {
  navy: '#193E52',
  blue: '#347EAA',
  sky: '#70B8D9',
  ivory: '#F8F1E3',
} as const;

export const PLATFORM_BRAND_NAME = 'DailyDoodh';
export const PLATFORM_BRAND_TAGLINE = 'Fresh Milk to Your Doorstep';

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getOnColor(hex: string): string {
  return getRelativeLuminance(hex) > 0.42 ? PDF_COLORS.slateDark : PDF_COLORS.white;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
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

export function resolveFontPaths(): { regular: string | null; bold: string | null } {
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

export function resolveSafeLocalOrDataLogo(logoUrl: unknown): Buffer | null {
  if (typeof logoUrl !== 'string') return null;
  const trimmed = logoUrl.trim();
  if (!trimmed) return null;

  // Strictly inline PNG/JPEG base64 data URIs up to 512 KB (no SVG/HTML/external fetch)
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

export async function loadTenantLogoBuffer(
  shopId: Types.ObjectId | string,
  shopInfo: {
    showLogo: boolean;
    logoAssetId: string | null;
    logoUrl: string | null;
  }
): Promise<Buffer | null> {
  if (!shopInfo.showLogo) return null;
  let logoBuffer: Buffer | null = null;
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
  return logoBuffer;
}

const cachedPlatformBrandAssets = new Map<string, Buffer | null>();

function loadLocalPlatformBrandPng(filename: string): Buffer | null {
  if (cachedPlatformBrandAssets.has(filename)) {
    return cachedPlatformBrandAssets.get(filename) ?? null;
  }
  const candidates = [
    path.resolve(process.cwd(), 'public', 'assets', 'brand', filename),
    path.resolve(__dirname, '../../../public/assets/brand', filename),
  ];
  for (const candidate of candidates) {
    try {
      if (!fs.existsSync(candidate)) continue;
      const stat = fs.statSync(candidate);
      if (stat.isFile() && stat.size > 0 && stat.size <= 512 * 1024) {
        const buf = fs.readFileSync(candidate);
        cachedPlatformBrandAssets.set(filename, buf);
        return buf;
      }
    } catch {
      // continue to next candidate
    }
  }
  cachedPlatformBrandAssets.set(filename, null);
  return null;
}

export function loadDailyDoodhPlatformIconBuffer(): Buffer | null {
  return loadLocalPlatformBrandPng('dailydoodh-icon-pdf.png');
}

export function loadDailyDoodhPlatformFullLogoBuffer(): Buffer | null {
  return loadLocalPlatformBrandPng('dailydoodh-logo-pdf.png');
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

const ONES_WORDS = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS_WORDS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n <= 0) return '';
  if (n < 20) return ONES_WORDS[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones > 0 ? `${TENS_WORDS[tens]} ${ONES_WORDS[ones]}` : TENS_WORDS[tens];
}

function threeDigitsToWords(n: number): string {
  if (n <= 0) return '';
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) {
    parts.push(`${ONES_WORDS[hundreds]} Hundred`);
  }
  if (rem > 0) {
    parts.push(twoDigitsToWords(rem));
  }
  return parts.join(' ');
}

function integerToIndianWords(nInput: number): string {
  const n = Math.floor(Math.abs(nInput));
  if (n === 0) return 'Zero';

  const parts: string[] = [];
  const crores = Math.floor(n / 10_000_000);
  let rem = n % 10_000_000;
  if (crores > 0) {
    parts.push(`${integerToIndianWords(crores)} Crore`);
  }

  const lakhs = Math.floor(rem / 100_000);
  rem %= 100_000;
  if (lakhs > 0) {
    parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
  }

  const thousands = Math.floor(rem / 1000);
  rem %= 1000;
  if (thousands > 0) {
    parts.push(`${twoDigitsToWords(thousands)} Thousand`);
  }

  if (rem > 0) {
    parts.push(threeDigitsToWords(rem));
  }

  return parts.join(' ');
}

export function formatPaiseInWordsIndian(paise: number): string {
  if (!Number.isFinite(paise)) return 'Rupees Zero Only';
  const rounded = Math.round(paise);
  const prefix = rounded < 0 ? 'Minus ' : '';
  const absPaise = Math.abs(rounded);
  const rupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;

  const rupeeWords = integerToIndianWords(rupees);
  if (remPaise === 0) {
    return `${prefix}Rupees ${rupeeWords} Only`;
  }
  const paiseWords = twoDigitsToWords(remPaise);
  return `${prefix}Rupees ${rupeeWords} and ${paiseWords} Paise Only`;
}

export function maskTransactionReference(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;
  if (s.length <= 4) {
    return '*'.repeat(s.length);
  }
  if (s.length <= 6) {
    return `${'*'.repeat(s.length - 2)}${s.slice(-2)}`;
  }
  return `****${s.slice(-4)}`;
}

export function formatBusinessDateDisplay(dateStr: string | null | undefined): string {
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

export function formatIstTimestampDisplay(dateVal: Date | string | null | undefined): string {
  if (!dateVal) return 'Unavailable';
  const dt = dateVal instanceof Date ? dateVal : new Date(String(dateVal));
  if (Number.isNaN(dt.getTime())) return 'Unavailable';
  const formatted = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(dt);
  return `${formatted} IST`;
}

export function formatMobileDisplay(mobile: string | null | undefined): string {
  if (!mobile) return '—';
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile;
}

export function formatPaymentMethodPdfLabel(method: string | null | undefined): string {
  switch (method) {
    case 'CASH':
      return 'Cash';
    case 'UPI':
      return 'UPI';
    case 'BANK_TRANSFER':
      return 'Bank Transfer';
    case 'CHEQUE':
      return 'Cheque (Cleared)';
    case 'OTHER':
      return 'Other';
    default:
      return method ? String(method).replace(/_/g, ' ') : 'Unavailable';
  }
}

export function sanitizeDownloadFilename(
  rawName: string,
  extension = '.pdf',
  fallbackBase = 'document'
): string {
  const cleaned = rawName
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = cleaned || fallbackBase;
  const normalizedExt = extension.startsWith('.') ? extension : `.${extension}`;
  return base.toLowerCase().endsWith(normalizedExt.toLowerCase())
    ? base
    : `${base}${normalizedExt}`;
}

export function sanitizePdfFilename(
  rawName: string,
  fallbackBase = 'document'
): string {
  return sanitizeDownloadFilename(rawName, '.pdf', fallbackBase);
}

export interface ResolvedPdfShopContext {
  shopInfo: {
    shopCode: string;
    shopName: string;
    displayName: string;
    tagline: string | null;
    ownerName: string;
    mobile: string;
    whatsappNumber: string | null;
    email: string;
    address: string;
    businessAddress: string;
    city: string;
    state: string;
    postalCode: string;
    logoUrl: string | null;
    logoAssetId: string | null;
    invoiceFooterNote: string | null;
    termsAndConditions: string | null;
    showLogo: boolean;
    showCustomerMobileAndAddress: boolean;
    showPoweredByDailyDoodh: boolean;
    hasSnapshotBrandingVersion: boolean;
    useUpdatedPlatformBranding: boolean;
  };
  primaryColor: string;
  accentColor: string;
  primaryOnColor: string;
  primaryText: string;
  primaryTint: string;
  primaryBorder: string;
  isShopLegacyReconstructed: boolean;
}

export async function resolveShopBrandingForPdf(
  shopId: Types.ObjectId | string,
  rawShopSnapInput: Record<string, unknown> | null | undefined
): Promise<ResolvedPdfShopContext> {
  const rawShopSnap = (rawShopSnapInput ?? {}) as Record<string, unknown>;
  const needShopFallback =
    !rawShopSnap.shopName ||
    !rawShopSnap.address ||
    !rawShopSnap.mobile ||
    rawShopSnap.logoUrl === undefined;

  const fallbackShop = needShopFallback
    ? ((await ShopModel.findById(shopId).lean()) as Record<string, unknown> | null)
    : null;

  const isShopLegacyReconstructed = Boolean(!rawShopSnap.shopName && fallbackShop);
  const fallbackBranding = ((fallbackShop?.documentBranding ?? {}) as Record<
    string,
    unknown
  >);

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
    (!rawShopSnap.shopName
      ? (fallbackShop?.whatsappNumber as string | null | undefined)
      : null) ??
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
      ? mixHex(primaryColor, PDF_COLORS.slateDark, 0.45)
      : primaryColor;
  const primaryTint = mixHex(primaryColor, PDF_COLORS.white, 0.92);
  const primaryBorder = mixHex(primaryColor, PDF_COLORS.white, 0.65);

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
  const showPoweredByDailyDoodh =
    rawShopSnap.showPoweredByDailyDoodh !== undefined
      ? Boolean(rawShopSnap.showPoweredByDailyDoodh)
      : !rawShopSnap.shopName &&
        fallbackBranding.showPoweredByDailyDoodh !== undefined
      ? Boolean(fallbackBranding.showPoweredByDailyDoodh)
      : true;

  return {
    shopInfo: {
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
        (!rawShopSnap.shopName
          ? (fallbackShop?.logoUrl as string | null | undefined)
          : null) ??
        null,
      logoAssetId,
      invoiceFooterNote:
        (rawShopSnap.invoiceFooterNote as string | null | undefined) ??
        (!rawShopSnap.shopName
          ? (fallbackShop?.invoiceFooterNote as string | null | undefined)
          : null) ??
        null,
      termsAndConditions,
      showLogo,
      showCustomerMobileAndAddress,
      showPoweredByDailyDoodh,
      hasSnapshotBrandingVersion,
      useUpdatedPlatformBranding,
    },
    primaryColor,
    accentColor,
    primaryOnColor,
    primaryText,
    primaryTint,
    primaryBorder,
    isShopLegacyReconstructed,
  };
}

export async function resolveCustomerInfoForPdf(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string,
  rawCustSnapInput: Record<string, unknown> | null | undefined
): Promise<{
  customerInfo: {
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber: string | null;
    addressLine1: string;
    locality: string | null;
    city: string;
    state: string;
    postalCode: string | null;
    fullAddressDisplay: string;
  };
  isCustomerLegacyReconstructed: boolean;
}> {
  const rawCustSnap = (rawCustSnapInput ?? {}) as Record<string, unknown>;
  const needCustFallback =
    !rawCustSnap.fullName || !rawCustSnap.customerCode || !rawCustSnap.addressLine1;

  const fallbackCustomer = needCustFallback
    ? ((await CustomerModel.findOne({ _id: customerId, shopId }).lean()) as Record<
        string,
        unknown
      > | null)
    : null;

  const isCustomerLegacyReconstructed = Boolean(
    !rawCustSnap.fullName && fallbackCustomer
  );

  const addressLine1 = String(
    rawCustSnap.addressLine1 ?? fallbackCustomer?.addressLine1 ?? ''
  );
  const locality =
    (rawCustSnap.locality as string | null | undefined) ??
    (fallbackCustomer?.locality as string | null | undefined) ??
    null;
  const city = String(rawCustSnap.city ?? fallbackCustomer?.city ?? '');
  const state = String(rawCustSnap.state ?? fallbackCustomer?.state ?? '');
  const postalCode =
    (rawCustSnap.postalCode as string | null | undefined) ??
    (fallbackCustomer?.postalCode as string | null | undefined) ??
    null;

  const addrParts = [
    addressLine1,
    locality,
    [city, state, postalCode].filter(Boolean).join(', '),
  ].filter(Boolean);

  return {
    customerInfo: {
      customerCode: String(
        rawCustSnap.customerCode ?? fallbackCustomer?.customerCode ?? '—'
      ),
      fullName: String(
        rawCustSnap.fullName ?? fallbackCustomer?.fullName ?? 'Unavailable'
      ),
      mobile: String(rawCustSnap.mobile ?? fallbackCustomer?.mobile ?? ''),
      whatsappNumber:
        (rawCustSnap.whatsappNumber as string | null | undefined) ??
        (fallbackCustomer?.whatsappNumber as string | null | undefined) ??
        null,
      addressLine1,
      locality,
      city,
      state,
      postalCode,
      fullAddressDisplay: addrParts.join(', ') || 'Address unavailable',
    },
    isCustomerLegacyReconstructed,
  };
}

export function drawDailyDoodhVectorMark(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number,
  fillColor: string
) {
  doc.save();
  doc.roundedRect(x, y, size, size, size * 0.24).fill(fillColor);

  const cx = x + size / 2;
  const topY = y + size * 0.2;
  const botY = y + size * 0.78;
  const halfW = size * 0.24;

  doc
    .moveTo(cx, topY)
    .bezierCurveTo(
      cx + halfW * 1.1,
      y + size * 0.45,
      cx + halfW,
      botY,
      cx,
      botY
    )
    .bezierCurveTo(
      cx - halfW,
      botY,
      cx - halfW * 1.1,
      y + size * 0.45,
      cx,
      topY
    )
    .closePath()
    .fill(getOnColor(fillColor));
  doc.restore();
}

export function drawDailyDoodhPlatformHeaderBadge(
  doc: PDFKit.PDFDocument,
  params: {
    rightBoxX: number;
    rightBoxW: number;
    y: number;
    primaryColor: string;
    primaryText: string;
    useUpdatedPlatformBranding: boolean;
  }
): number {
  const {
    rightBoxX,
    rightBoxW,
    y,
    primaryColor,
    primaryText,
    useUpdatedPlatformBranding,
  } = params;

  if (useUpdatedPlatformBranding) {
    const iconBuf = loadDailyDoodhPlatformIconBuffer();
    if (iconBuf) {
      try {
        const iconSize = 20;
        const textW = 102;
        const iconX = rightBoxX + rightBoxW - textW - iconSize - 5;
        doc.image(iconBuf, iconX, y, {
          fit: [iconSize, iconSize],
          align: 'center',
          valign: 'center',
        });
        doc
          .font('BodyBold')
          .fontSize(10.2)
          .fillColor(PLATFORM_BRAND_COLORS.navy)
          .text(PLATFORM_BRAND_NAME, rightBoxX + rightBoxW - textW, y + 0.5, {
            width: textW,
            align: 'right',
          });
        doc
          .font('Body')
          .fontSize(6.6)
          .fillColor(PLATFORM_BRAND_COLORS.blue)
          .text(PLATFORM_BRAND_TAGLINE, rightBoxX + rightBoxW - textW, y + 12.5, {
            width: textW,
            align: 'right',
          });
        return 26;
      } catch {
        // Fallback cleanly to vector mark if image embedding fails
      }
    }
  }

  drawDailyDoodhVectorMark(doc, rightBoxX + rightBoxW - 96, y, 18, primaryColor);
  doc
    .font('BodyBold')
    .fontSize(10.5)
    .fillColor(primaryText)
    .text(PLATFORM_BRAND_NAME, rightBoxX + rightBoxW - 74, y + 2, {
      width: 74,
      align: 'right',
    });
  return 24;
}

export function drawShopHeaderBlock(
  doc: PDFKit.PDFDocument,
  params: {
    branding: ResolvedPdfShopContext;
    logoBuffer: Buffer | null;
    documentHeading: string;
    documentNumber: string;
    dateLabel: string;
    statusLabel: string;
    statusColor: string;
    metaExtraLine?: string | null;
  }
): number {
  const { branding, logoBuffer } = params;
  const { shopInfo, primaryColor, accentColor, primaryOnColor, primaryText } = branding;

  doc.rect(0, 0, PAGE_WIDTH, 6).fill(primaryColor);

  const y = MARGIN_TOP;
  const leftX = MARGIN_X;
  let shopTextX = leftX;
  const shopTextWidth = shopInfo.showLogo ? 255 : 305;

  if (shopInfo.showLogo) {
    if (logoBuffer) {
      try {
        doc.image(logoBuffer, leftX, y, {
          fit: [44, 44],
          align: 'center',
          valign: 'center',
        });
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
      .fillColor(PDF_COLORS.slateText)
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
      .fillColor(PDF_COLORS.slateMuted)
      .text(shopContactLine, shopTextX, leftCurY + 2, { width: shopTextWidth });
    leftCurY = doc.y;
  }
  const headerLeftBottom = Math.max(shopInfo.showLogo ? y + 46 : y + 20, leftCurY);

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

  doc
    .font('BodyBold')
    .fontSize(10)
    .fillColor(primaryText)
    .text(params.documentHeading, rightBoxX, y + rightOffsetY, {
      width: rightBoxW,
      align: 'right',
    });

  doc
    .font('BodyBold')
    .fontSize(13)
    .fillColor(accentColor)
    .text(params.documentNumber, rightBoxX, y + rightOffsetY + 14, {
      width: rightBoxW,
      align: 'right',
    });

  doc
    .font('Body')
    .fontSize(8.5)
    .fillColor(PDF_COLORS.slateText)
    .text(params.dateLabel, rightBoxX, y + rightOffsetY + 32, {
      width: rightBoxW,
      align: 'right',
    });

  let nextRightY = y + rightOffsetY + 45;
  if (params.metaExtraLine) {
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(params.metaExtraLine, rightBoxX, nextRightY, {
        width: rightBoxW,
        align: 'right',
      });
    nextRightY += 12;
  }

  doc
    .font('BodyBold')
    .fontSize(8.5)
    .fillColor(params.statusColor)
    .text(`Status: ${params.statusLabel}`, rightBoxX, nextRightY, {
      width: rightBoxW,
      align: 'right',
    });

  const nextY = Math.max(headerLeftBottom, nextRightY + 14) + 10;

  doc
    .moveTo(MARGIN_X, nextY)
    .lineTo(MARGIN_X + CONTENT_WIDTH, nextY)
    .lineWidth(1)
    .strokeColor(PDF_COLORS.borderLight)
    .stroke();

  return nextY + 10;
}

export function drawDiagonalWatermark(
  doc: PDFKit.PDFDocument,
  text: string,
  color = PDF_COLORS.red
) {
  doc.save();
  doc.translate(PAGE_WIDTH / 2, PAGE_HEIGHT / 2);
  doc.rotate(-35);
  doc
    .font('BodyBold')
    .fontSize(74)
    .fillColor(color)
    .fillOpacity(0.13)
    .text(text, -210, -37, { width: 420, align: 'center' });
  doc.restore();
}

export function finalizePdfPagesFooter(
  doc: PDFKit.PDFDocument,
  params: {
    showPoweredByDailyDoodh: boolean;
    useUpdatedPlatformBranding?: boolean;
    watermarkText?: string | null;
    watermarkColor?: string;
    thankYouBaseText?: string;
  }
): number {
  const pageRange = doc.bufferedPageRange();
  const baseText = params.thankYouBaseText || 'Thank you for your business!';
  const useUpdatedBrandFooter = Boolean(
    params.showPoweredByDailyDoodh && params.useUpdatedPlatformBranding
  );
  const footerLeftText = params.showPoweredByDailyDoodh
    ? useUpdatedBrandFooter
      ? `${baseText}  ·  Powered by ${PLATFORM_BRAND_NAME} — ${PLATFORM_BRAND_TAGLINE}`
      : `${baseText}  ·  Powered by ${PLATFORM_BRAND_NAME}`
    : baseText;
  const footerIconBuf = useUpdatedBrandFooter
    ? loadDailyDoodhPlatformIconBuffer()
    : null;

  for (let idx = 0; idx < pageRange.count; idx += 1) {
    doc.switchToPage(pageRange.start + idx);

    if (params.watermarkText) {
      drawDiagonalWatermark(
        doc,
        params.watermarkText,
        params.watermarkColor ?? PDF_COLORS.red
      );
    }

    doc
      .moveTo(MARGIN_X, FOOTER_Y - 6)
      .lineTo(MARGIN_X + CONTENT_WIDTH, FOOTER_Y - 6)
      .lineWidth(0.6)
      .strokeColor(PDF_COLORS.borderLight)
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
        useUpdatedBrandFooter ? PLATFORM_BRAND_COLORS.navy : PDF_COLORS.slateMuted
      )
      .text(footerLeftText, footerTextX, FOOTER_Y, {
        width: CONTENT_WIDTH - 90 - (footerTextX - MARGIN_X),
        lineBreak: false,
      });

    doc
      .font('BodyBold')
      .fontSize(7.8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(
        `Page ${idx + 1} of ${pageRange.count}`,
        MARGIN_X + CONTENT_WIDTH - 90,
        FOOTER_Y,
        { width: 90, align: 'right', lineBreak: false }
      );
  }

  return pageRange.count;
}
