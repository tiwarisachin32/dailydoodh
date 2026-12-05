import crypto from 'node:crypto';
import type { Types } from 'mongoose';
import sharp, { type Metadata } from 'sharp';
import { ShopModel, type IShopDocumentBranding } from '../models/Shop.ts';
import {
  SHOP_LOGO_ASSET_STATUS,
  ShopLogoAssetModel,
} from '../models/ShopLogoAsset.ts';
import { recordAuditLog } from './auditService.ts';
import { AppError } from '../utils/errors.ts';
import { isValidIndianMobile, normalizeMobile } from '../utils/sanitize.ts';
import {
  generateFixedUpiQrDataUrl,
  normalizeUpiId,
  resolveShopUpiSettings,
  validateUpiId,
} from './upiQrService.ts';
import {
  resolveShopWhatsAppSettings,
  validateWhatsAppTemplate,
  type ResolvedShopWhatsAppSettings,
} from './whatsappShareService.ts';

export const DEFAULT_BRAND_PRIMARY_COLOR = '#00897B';
export const DEFAULT_BRAND_ACCENT_COLOR = '#0F172A';
export const MAX_LOGO_UPLOAD_BYTES = 1_048_576; // 1 MB
export const MIN_LOGO_DIMENSION_PX = 16;
export const MAX_LOGO_INPUT_DIMENSION_PX = 4096;
export const LOGO_MAX_OUTPUT_DIMENSION_PX = 480;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export interface ResolvedDocumentSettings {
  displayName: string;
  displayNameOverride: string | null;
  shopName: string;
  tagline: string | null;
  businessAddress: string;
  businessAddressOverride: string | null;
  defaultBusinessAddress: string;
  contactMobile: string | null;
  contactMobileOverride: string | null;
  defaultContactMobile: string | null;
  whatsappNumber: string | null;
  primaryColor: string;
  accentColor: string;
  invoiceFooterNote: string | null;
  termsAndConditions: string | null;
  logoAssetId: string | null;
  logoUrl: string | null;
  hasLogo: boolean;
  logoMeta: {
    id: string;
    mimeType: 'image/png' | 'image/jpeg';
    width: number;
    height: number;
    byteSize: number;
  } | null;
  showLogo: boolean;
  showCustomerMobileAndAddress: boolean;
  showDeliverySummary: boolean;
  showPoweredByDailyDoodh: boolean;
  showPreviousBalanceOnInvoice: boolean;
  showPaymentInstructionsOnInvoice: boolean;
  enableUpiQr: boolean;
  upiId: string | null;
  upiDisplayName: string | null;
  effectiveUpiPayeeName: string;
  showUpiQrOnInvoices: boolean;
  bankPaymentInstructions: string | null;
  isUpiConfigValid: boolean;
  upiValidationError: string | null;
  upiPaymentUri: string | null;
  upiQrDataUrl: string | null;
  upiOwnershipDisclaimer: string;
  whatsappSharing: ResolvedShopWhatsAppSettings;
  initials: string;
  defaults: {
    primaryColor: string;
    accentColor: string;
  };
}

export function normalizeHexColor(
  raw: unknown,
  fallback: string
): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return fallback;
  return trimmed.toUpperCase();
}

export function getShopInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w));
  if (words.length === 0) return 'DD';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function formatDefaultShopAddress(shop: {
  address?: unknown;
  locality?: unknown;
  city?: unknown;
  state?: unknown;
  postalCode?: unknown;
}): string {
  const parts = [
    typeof shop.address === 'string' ? shop.address.trim() : '',
    typeof shop.locality === 'string' ? shop.locality.trim() : '',
    [
      typeof shop.city === 'string' ? shop.city.trim() : '',
      typeof shop.state === 'string' ? shop.state.trim() : '',
      typeof shop.postalCode === 'string' ? shop.postalCode.trim() : '',
    ]
      .filter(Boolean)
      .join(', '),
  ].filter(Boolean);
  return parts.join(', ');
}

export function isSafeLegacyLocalLogoPath(logoUrl: unknown): boolean {
  if (typeof logoUrl !== 'string') return false;
  const trimmed = logoUrl.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return false;
  }
  const cleaned = trimmed.replace(/^\/+/, '');
  return cleaned.startsWith('assets/') && /\.(png|jpe?g)$/i.test(cleaned);
}

export function resolveShopDocumentSettings(
  shop: Record<string, unknown>,
  activeLogoAsset?: {
    _id: Types.ObjectId | string;
    mimeType: 'image/png' | 'image/jpeg';
    width: number;
    height: number;
    byteSize: number;
  } | null
): ResolvedDocumentSettings {
  const branding = (shop.documentBranding ?? {}) as IShopDocumentBranding;
  const shopName =
    typeof shop.shopName === 'string' && shop.shopName.trim()
      ? shop.shopName.trim()
      : 'Dairy Shop';
  const defaultBusinessAddress = formatDefaultShopAddress(shop);
  const defaultContactMobile =
    typeof shop.mobile === 'string' && shop.mobile.trim()
      ? shop.mobile.trim()
      : null;

  const displayNameOverride =
    typeof branding.displayName === 'string' && branding.displayName.trim()
      ? branding.displayName.trim()
      : null;
  const tagline =
    typeof branding.tagline === 'string' && branding.tagline.trim()
      ? branding.tagline.trim()
      : null;
  const businessAddressOverride =
    typeof branding.businessAddress === 'string' &&
    branding.businessAddress.trim()
      ? branding.businessAddress.trim()
      : null;
  const contactMobileOverride =
    typeof branding.contactMobile === 'string' && branding.contactMobile.trim()
      ? branding.contactMobile.trim()
      : null;
  const termsAndConditions =
    typeof branding.termsAndConditions === 'string' &&
    branding.termsAndConditions.trim()
      ? branding.termsAndConditions.trim()
      : null;

  const logoAssetId =
    typeof branding.logoAssetId === 'string' && branding.logoAssetId.trim()
      ? branding.logoAssetId.trim()
      : activeLogoAsset
      ? String(activeLogoAsset._id)
      : null;

  const legacySafeUrl = isSafeLegacyLocalLogoPath(shop.logoUrl)
    ? String(shop.logoUrl).trim()
    : null;

  const resolvedLogoUrl = logoAssetId
    ? `/api/shop/document-settings/logo/${logoAssetId}`
    : legacySafeUrl;

  const displayName = displayNameOverride ?? shopName;
  const resolvedUpi = resolveShopUpiSettings(shop, displayName);

  return {
    displayName,
    displayNameOverride,
    shopName,
    tagline,
    businessAddress: businessAddressOverride ?? defaultBusinessAddress,
    businessAddressOverride,
    defaultBusinessAddress,
    contactMobile: contactMobileOverride ?? defaultContactMobile,
    contactMobileOverride,
    defaultContactMobile,
    whatsappNumber:
      typeof shop.whatsappNumber === 'string' && shop.whatsappNumber.trim()
        ? shop.whatsappNumber.trim()
        : null,
    primaryColor: normalizeHexColor(
      branding.primaryColor,
      DEFAULT_BRAND_PRIMARY_COLOR
    ),
    accentColor: normalizeHexColor(
      branding.accentColor,
      DEFAULT_BRAND_ACCENT_COLOR
    ),
    invoiceFooterNote:
      typeof shop.invoiceFooterNote === 'string' &&
      shop.invoiceFooterNote.trim()
        ? shop.invoiceFooterNote.trim()
        : null,
    termsAndConditions,
    logoAssetId,
    logoUrl: resolvedLogoUrl,
    hasLogo: Boolean(logoAssetId || legacySafeUrl),
    logoMeta: activeLogoAsset
      ? {
          id: String(activeLogoAsset._id),
          mimeType: activeLogoAsset.mimeType,
          width: activeLogoAsset.width,
          height: activeLogoAsset.height,
          byteSize: activeLogoAsset.byteSize,
        }
      : null,
    showLogo: branding.showLogo !== false,
    showCustomerMobileAndAddress: branding.showCustomerMobileAndAddress !== false,
    showDeliverySummary: branding.showDeliverySummary !== false,
    showPoweredByDailyDoodh: branding.showPoweredByDailyDoodh !== false,
    showPreviousBalanceOnInvoice: shop.showPreviousBalanceOnInvoice !== false,
    showPaymentInstructionsOnInvoice:
      shop.showPaymentInstructionsOnInvoice !== false,
    enableUpiQr: resolvedUpi.enableUpiQr,
    upiId: resolvedUpi.upiId,
    upiDisplayName: resolvedUpi.upiDisplayName,
    effectiveUpiPayeeName: resolvedUpi.effectivePayeeName,
    showUpiQrOnInvoices: resolvedUpi.showUpiQrOnInvoices,
    bankPaymentInstructions: resolvedUpi.bankPaymentInstructions,
    isUpiConfigValid: resolvedUpi.isUpiConfigValid,
    upiValidationError: resolvedUpi.upiValidationError,
    upiPaymentUri: resolvedUpi.upiPaymentUri,
    upiQrDataUrl: null,
    upiOwnershipDisclaimer: resolvedUpi.upiOwnershipDisclaimer,
    whatsappSharing: resolveShopWhatsAppSettings(shop),
    initials: getShopInitials(displayName),
    defaults: {
      primaryColor: DEFAULT_BRAND_PRIMARY_COLOR,
      accentColor: DEFAULT_BRAND_ACCENT_COLOR,
    },
  };
}

async function withLocalUpiQrPreview(
  resolved: ResolvedDocumentSettings
): Promise<ResolvedDocumentSettings> {
  if (!resolved.enableUpiQr || !resolved.isUpiConfigValid || !resolved.upiPaymentUri) {
    return {
      ...resolved,
      upiQrDataUrl: null,
    };
  }
  const upiQrDataUrl = await generateFixedUpiQrDataUrl(resolved.upiPaymentUri, 280);
  return {
    ...resolved,
    upiQrDataUrl,
  };
}

export function buildCustomerDocumentSnapshot(customer: Record<string, unknown>) {
  return {
    customerCode: String(customer.customerCode),
    fullName: String(customer.fullName),
    mobile: String(customer.mobile),
    whatsappNumber: (customer.whatsappNumber as string | null) ?? null,
    addressLine1: String(customer.addressLine1),
    locality: (customer.locality as string | null) ?? null,
    city: String(customer.city),
    state: String(customer.state),
    postalCode: (customer.postalCode as string | null) ?? null,
    status: String(customer.status),
  };
}

export function buildShopBrandingSnapshot(shop: Record<string, unknown>) {
  const branding = resolveShopDocumentSettings(shop);
  return {
    shopCode: String(shop.shopCode),
    shopName: String(shop.shopName),
    ownerName: String(shop.ownerName),
    mobile: String(shop.mobile),
    whatsappNumber: (shop.whatsappNumber as string | null) ?? null,
    email: String(shop.email),
    address: String(shop.address),
    locality: (shop.locality as string | null) ?? null,
    city: String(shop.city),
    state: String(shop.state),
    postalCode: String(shop.postalCode),
    logoUrl: (shop.logoUrl as string | null) ?? null,
    upiId: (shop.upiId as string | null) ?? null,
    upiDisplayName: (shop.upiDisplayName as string | null) ?? null,
    bankPaymentInstructions: (shop.bankPaymentInstructions as string | null) ?? null,
    invoiceFooterNote: branding.invoiceFooterNote,
    showPreviousBalanceOnInvoice: branding.showPreviousBalanceOnInvoice,
    showPaymentInstructionsOnInvoice: branding.showPaymentInstructionsOnInvoice,
    displayName: branding.displayName,
    tagline: branding.tagline,
    businessAddress: branding.businessAddress,
    contactMobile: branding.contactMobile,
    logoAssetId: branding.logoAssetId,
    primaryColor: branding.primaryColor,
    accentColor: branding.accentColor,
    termsAndConditions: branding.termsAndConditions,
    showLogo: branding.showLogo,
    showCustomerMobileAndAddress: branding.showCustomerMobileAndAddress,
    showDeliverySummary: branding.showDeliverySummary,
    showPoweredByDailyDoodh: branding.showPoweredByDailyDoodh,
    brandingSnapshotVersion: 3,
    platformBrandingVersion: 2,
    platformTagline: 'Fresh Milk to Your Doorstep',
  };
}

export async function getShopDocumentSettings(
  shopId: Types.ObjectId | string
): Promise<ResolvedDocumentSettings> {
  // Strictly READ-ONLY: never modifies existing shop records on read
  const shop = await ShopModel.findById(shopId).lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const branding = (shop.documentBranding ?? {}) as IShopDocumentBranding;
  const activeLogoAsset = branding.logoAssetId
    ? await ShopLogoAssetModel.findOne({
        _id: branding.logoAssetId,
        shopId,
      })
        .select('_id mimeType width height byteSize status')
        .lean()
    : null;

  return withLocalUpiQrPreview(
    resolveShopDocumentSettings(
      shop as unknown as Record<string, unknown>,
      activeLogoAsset
    )
  );
}

export interface UpdateDocumentSettingsInput {
  displayName?: string | null;
  tagline?: string | null;
  businessAddress?: string | null;
  contactMobile?: string | null;
  whatsappNumber?: string | null;
  primaryColor?: string;
  accentColor?: string;
  invoiceFooterNote?: string | null;
  termsAndConditions?: string | null;
  showLogo?: boolean;
  showCustomerMobileAndAddress?: boolean;
  showDeliverySummary?: boolean;
  showPoweredByDailyDoodh?: boolean;
  showPreviousBalanceOnInvoice?: boolean;
  showPaymentInstructionsOnInvoice?: boolean;
  enableUpiQr?: boolean;
  upiId?: string | null;
  upiDisplayName?: string | null;
  showUpiQrOnInvoices?: boolean;
  bankPaymentInstructions?: string | null;
  whatsappIncludeUpiInstructions?: boolean;
  whatsappTemplates?: {
    monthlyInvoice?: string | null;
    paymentReceipt?: string | null;
    refundReceipt?: string | null;
    outstandingReminder?: string | null;
    advanceBalance?: string | null;
    accountStatement?: string | null;
  };
  resetToDefaults?: boolean;
}

export async function updateShopDocumentSettings(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: UpdateDocumentSettingsInput
): Promise<ResolvedDocumentSettings> {
  const shop = await ShopModel.findById(shopId);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const currentBranding: IShopDocumentBranding = {
    ...(shop.documentBranding ?? {}),
  };

  const updatedFields: string[] = [];

  if (input.resetToDefaults) {
    shop.documentBranding = {
      displayName: null,
      tagline: null,
      businessAddress: null,
      contactMobile: null,
      logoAssetId: currentBranding.logoAssetId ?? null,
      primaryColor: DEFAULT_BRAND_PRIMARY_COLOR,
      accentColor: DEFAULT_BRAND_ACCENT_COLOR,
      termsAndConditions: null,
      showLogo: true,
      showCustomerMobileAndAddress: true,
      showDeliverySummary: true,
      showPoweredByDailyDoodh: true,
      enableUpiQr: currentBranding.enableUpiQr,
      showUpiQrOnInvoices: currentBranding.showUpiQrOnInvoices,
      whatsappIncludeUpiInstructions:
        currentBranding.whatsappIncludeUpiInstructions,
      whatsappTemplates: currentBranding.whatsappTemplates,
    };
    shop.invoiceFooterNote = null;
    shop.showPreviousBalanceOnInvoice = true;
    shop.showPaymentInstructionsOnInvoice = true;
    updatedFields.push('resetToDefaults');
  } else {
    if (input.displayName !== undefined) {
      const nextVal = input.displayName?.trim() || null;
      currentBranding.displayName =
        nextVal && nextVal === shop.shopName.trim() ? null : nextVal;
      updatedFields.push('displayName');
    }

    if (input.tagline !== undefined) {
      currentBranding.tagline = input.tagline?.trim() || null;
      updatedFields.push('tagline');
    }

    if (input.businessAddress !== undefined) {
      const defaultAddr = formatDefaultShopAddress(
        shop as unknown as Record<string, unknown>
      );
      const nextAddr = input.businessAddress?.trim() || null;
      currentBranding.businessAddress =
        nextAddr && nextAddr === defaultAddr ? null : nextAddr;
      updatedFields.push('businessAddress');
    }

    if (input.contactMobile !== undefined) {
      const raw = input.contactMobile?.trim() || '';
      if (!raw) {
        currentBranding.contactMobile = null;
      } else {
        const norm = normalizeMobile(raw);
        if (!isValidIndianMobile(norm)) {
          throw new AppError(
            400,
            'INVALID_INDIAN_MOBILE',
            'Please enter a valid 10-digit Indian contact mobile number.'
          );
        }
        currentBranding.contactMobile = norm === shop.mobile ? null : norm;
      }
      updatedFields.push('contactMobile');
    }

    if (input.whatsappNumber !== undefined) {
      const rawWa = input.whatsappNumber?.trim() || '';
      if (!rawWa) {
        shop.whatsappNumber = null;
      } else {
        const normWa = normalizeMobile(rawWa);
        if (!isValidIndianMobile(normWa)) {
          throw new AppError(
            400,
            'INVALID_INDIAN_MOBILE',
            'Please enter a valid 10-digit Indian WhatsApp number.'
          );
        }
        shop.whatsappNumber = normWa;
      }
      updatedFields.push('whatsappNumber');
    }

    if (input.primaryColor !== undefined) {
      currentBranding.primaryColor = input.primaryColor.toUpperCase();
      updatedFields.push('primaryColor');
    }

    if (input.accentColor !== undefined) {
      currentBranding.accentColor = input.accentColor.toUpperCase();
      updatedFields.push('accentColor');
    }

    if (input.invoiceFooterNote !== undefined) {
      shop.invoiceFooterNote = input.invoiceFooterNote?.trim() || null;
      updatedFields.push('invoiceFooterNote');
    }

    if (input.termsAndConditions !== undefined) {
      currentBranding.termsAndConditions =
        input.termsAndConditions?.trim() || null;
      updatedFields.push('termsAndConditions');
    }

    if (input.showLogo !== undefined) {
      currentBranding.showLogo = input.showLogo;
      updatedFields.push('showLogo');
    }

    if (input.showCustomerMobileAndAddress !== undefined) {
      currentBranding.showCustomerMobileAndAddress =
        input.showCustomerMobileAndAddress;
      updatedFields.push('showCustomerMobileAndAddress');
    }

    if (input.showDeliverySummary !== undefined) {
      currentBranding.showDeliverySummary = input.showDeliverySummary;
      updatedFields.push('showDeliverySummary');
    }

    if (input.showPoweredByDailyDoodh !== undefined) {
      currentBranding.showPoweredByDailyDoodh = input.showPoweredByDailyDoodh;
      updatedFields.push('showPoweredByDailyDoodh');
    }

    if (input.showPreviousBalanceOnInvoice !== undefined) {
      shop.showPreviousBalanceOnInvoice = input.showPreviousBalanceOnInvoice;
      updatedFields.push('showPreviousBalanceOnInvoice');
    }

    if (input.showPaymentInstructionsOnInvoice !== undefined) {
      shop.showPaymentInstructionsOnInvoice =
        input.showPaymentInstructionsOnInvoice;
      updatedFields.push('showPaymentInstructionsOnInvoice');
    }

    if (input.upiId !== undefined) {
      const normalizedUpi = normalizeUpiId(input.upiId);
      if (!normalizedUpi) {
        shop.upiId = null;
      } else {
        const check = validateUpiId(normalizedUpi);
        if (!check.valid || !check.normalized) {
          throw new AppError(
            400,
            'INVALID_UPI_ID',
            check.reason ?? 'Please enter a valid UPI ID.'
          );
        }
        shop.upiId = check.normalized;
      }
      updatedFields.push('upiId');
    }

    if (input.upiDisplayName !== undefined) {
      shop.upiDisplayName = input.upiDisplayName?.trim() || null;
      updatedFields.push('upiDisplayName');
    }

    if (input.bankPaymentInstructions !== undefined) {
      shop.bankPaymentInstructions =
        input.bankPaymentInstructions?.trim() || null;
      updatedFields.push('bankPaymentInstructions');
    }

    if (input.enableUpiQr !== undefined) {
      currentBranding.enableUpiQr = input.enableUpiQr;
      updatedFields.push('enableUpiQr');
    }

    if (input.showUpiQrOnInvoices !== undefined) {
      currentBranding.showUpiQrOnInvoices = input.showUpiQrOnInvoices;
      updatedFields.push('showUpiQrOnInvoices');
    }

    if (input.whatsappIncludeUpiInstructions !== undefined) {
      currentBranding.whatsappIncludeUpiInstructions =
        input.whatsappIncludeUpiInstructions;
      updatedFields.push('whatsappIncludeUpiInstructions');
    }

    if (input.whatsappTemplates !== undefined) {
      const nextTemplates = {
        ...(currentBranding.whatsappTemplates ?? {}),
      };
      const keys = [
        'monthlyInvoice',
        'paymentReceipt',
        'refundReceipt',
        'outstandingReminder',
        'advanceBalance',
        'accountStatement',
      ] as const;

      for (const key of keys) {
        const incoming = input.whatsappTemplates[key];
        if (incoming === undefined) continue;
        if (incoming === null || incoming.trim() === '') {
          nextTemplates[key] = null;
        } else {
          const validation = validateWhatsAppTemplate(incoming);
          if (!validation.valid) {
            throw new AppError(
              400,
              'INVALID_WHATSAPP_TEMPLATE',
              validation.error ?? `Invalid WhatsApp template for ${key}.`
            );
          }
          nextTemplates[key] = validation.normalized;
        }
      }

      currentBranding.whatsappTemplates = nextTemplates;
      updatedFields.push('whatsappTemplates');
    }

    // Require valid UPI ID whenever UPI QR is enabled
    if (currentBranding.enableUpiQr === true) {
      const effectiveCheck = validateUpiId(shop.upiId);
      if (!effectiveCheck.valid) {
        throw new AppError(
          400,
          'UPI_ID_REQUIRED',
          'Please provide a valid shop UPI ID (for example, dairyshop@okicici) before enabling UPI QR.'
        );
      }
    }

    shop.documentBranding = currentBranding;
  }

  await shop.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'SHOP_DOCUMENT_SETTINGS_UPDATED',
    entityType: 'Shop',
    entityId: String(shop._id),
    metadata: { updatedFields },
  });

  const activeLogoAsset = shop.documentBranding?.logoAssetId
    ? await ShopLogoAssetModel.findOne({
        _id: shop.documentBranding.logoAssetId,
        shopId: shop._id,
      })
        .select('_id mimeType width height byteSize')
        .lean()
    : null;

  return withLocalUpiQrPreview(
    resolveShopDocumentSettings(
      shop.toJSON() as unknown as Record<string, unknown>,
      activeLogoAsset
    )
  );
}

export function detectImageFormatByMagicBytes(
  buffer: Buffer
): 'png' | 'jpeg' | 'webp' | null {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // Reject SVG / XML / HTML / script payloads upfront (even if polyglot)
  const headText = buffer
    .subarray(0, Math.min(buffer.length, 512))
    .toString('utf8')
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith('<svg') ||
    headText.startsWith('<?xml') ||
    headText.startsWith('<!doctype') ||
    headText.startsWith('<html') ||
    headText.startsWith('<script') ||
    headText.includes('<svg') ||
    headText.includes('<script')
  ) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

export async function uploadShopLogo(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  fileBuffer: Buffer,
  claimedMimeType?: string
): Promise<ResolvedDocumentSettings> {
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    throw new AppError(400, 'LOGO_FILE_REQUIRED', 'Please choose a PNG, JPEG, or WebP logo file.');
  }
  if (fileBuffer.length > MAX_LOGO_UPLOAD_BYTES) {
    throw new AppError(
      413,
      'LOGO_FILE_TOO_LARGE',
      'Logo file exceeds the 1 MB maximum upload size.'
    );
  }

  if (
    claimedMimeType &&
    claimedMimeType.toLowerCase().includes('svg')
  ) {
    throw new AppError(
      400,
      'UNSUPPORTED_LOGO_FORMAT',
      'SVG logos are not permitted. Please upload a PNG, JPEG, or WebP image.'
    );
  }

  const detectedMagic = detectImageFormatByMagicBytes(fileBuffer);
  if (!detectedMagic) {
    throw new AppError(
      400,
      'INVALID_LOGO_SIGNATURE',
      'Invalid or unsupported image file. Only genuine PNG, JPEG, and WebP images are accepted.'
    );
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(fileBuffer, {
      limitInputPixels: 16_777_216,
      failOn: 'error',
    }).metadata();
  } catch {
    throw new AppError(
      400,
      'CORRUPTED_LOGO_IMAGE',
      'The uploaded image file is corrupted or unreadable.'
    );
  }

  if (
    !metadata.format ||
    !['png', 'jpeg', 'webp'].includes(metadata.format) ||
    !metadata.width ||
    !metadata.height ||
    metadata.width < MIN_LOGO_DIMENSION_PX ||
    metadata.height < MIN_LOGO_DIMENSION_PX ||
    metadata.width > MAX_LOGO_INPUT_DIMENSION_PX ||
    metadata.height > MAX_LOGO_INPUT_DIMENSION_PX
  ) {
    throw new AppError(
      400,
      'INVALID_LOGO_DIMENSIONS',
      `Logo dimensions must be between ${MIN_LOGO_DIMENSION_PX}x${MIN_LOGO_DIMENSION_PX} and ${MAX_LOGO_INPUT_DIMENSION_PX}x${MAX_LOGO_INPUT_DIMENSION_PX} pixels.`
    );
  }

  // Re-encode to clean PDFKit-compatible PNG/JPEG, preserving aspect ratio & stripping EXIF metadata
  const usePng = Boolean(metadata.hasAlpha) || metadata.format === 'png';
  let outputBuffer: Buffer;
  try {
    const pipeline = sharp(fileBuffer, {
      limitInputPixels: 16_777_216,
      failOn: 'error',
    })
      .rotate()
      .resize({
        width: LOGO_MAX_OUTPUT_DIMENSION_PX,
        height: LOGO_MAX_OUTPUT_DIMENSION_PX,
        fit: 'inside',
        withoutEnlargement: true,
      });

    outputBuffer = usePng
      ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
      : await pipeline.jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer();
  } catch {
    throw new AppError(
      400,
      'LOGO_PROCESSING_FAILED',
      'Unable to process the uploaded logo image. Please try another PNG, JPEG, or WebP file.'
    );
  }

  if (outputBuffer.length === 0 || outputBuffer.length > MAX_LOGO_UPLOAD_BYTES) {
    throw new AppError(
      400,
      'LOGO_OUTPUT_TOO_LARGE',
      'Processed logo exceeds the 1 MB storage limit. Please upload a smaller image.'
    );
  }

  const outMeta = await sharp(outputBuffer).metadata();
  const outWidth = outMeta.width ?? metadata.width;
  const outHeight = outMeta.height ?? metadata.height;
  const outMimeType: 'image/png' | 'image/jpeg' = usePng
    ? 'image/png'
    : 'image/jpeg';
  const sha256 = crypto.createHash('sha256').update(outputBuffer).digest('hex');

  const shop = await ShopModel.findById(shopId);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  // Persist new tenant-scoped binary logo asset
  const createdAsset = await ShopLogoAssetModel.create({
    shopId: shop._id,
    mimeType: outMimeType,
    data: outputBuffer,
    byteSize: outputBuffer.length,
    width: outWidth,
    height: outHeight,
    sha256,
    status: SHOP_LOGO_ASSET_STATUS.ACTIVE,
    uploadedBy: actorUserId,
  });

  // Archive previous ACTIVE assets WITHOUT deleting them so historical invoice snapshots retain their logos
  await ShopLogoAssetModel.updateMany(
    {
      shopId: shop._id,
      _id: { $ne: createdAsset._id },
      status: SHOP_LOGO_ASSET_STATUS.ACTIVE,
    },
    { $set: { status: SHOP_LOGO_ASSET_STATUS.ARCHIVED } }
  );

  const nextAssetId = String(createdAsset._id);
  const currentBranding: IShopDocumentBranding = {
    ...(shop.documentBranding ?? {}),
  };
  currentBranding.logoAssetId = nextAssetId;
  shop.documentBranding = currentBranding;
  shop.logoUrl = `/api/shop/document-settings/logo/${nextAssetId}`;
  await shop.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'SHOP_DOCUMENT_SETTINGS_LOGO_UPDATED',
    entityType: 'ShopLogoAsset',
    entityId: nextAssetId,
    metadata: {
      mimeType: outMimeType,
      width: outWidth,
      height: outHeight,
      byteSize: outputBuffer.length,
    },
  });

  return resolveShopDocumentSettings(
    shop.toJSON() as unknown as Record<string, unknown>,
    {
      _id: createdAsset._id,
      mimeType: outMimeType,
      width: outWidth,
      height: outHeight,
      byteSize: outputBuffer.length,
    }
  );
}

export async function removeShopLogo(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string
): Promise<ResolvedDocumentSettings> {
  const shop = await ShopModel.findById(shopId);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  // Archive active assets WITHOUT deleting them so historical invoices keep their snapshotted logo
  await ShopLogoAssetModel.updateMany(
    {
      shopId: shop._id,
      status: SHOP_LOGO_ASSET_STATUS.ACTIVE,
    },
    { $set: { status: SHOP_LOGO_ASSET_STATUS.ARCHIVED } }
  );

  const currentBranding: IShopDocumentBranding = {
    ...(shop.documentBranding ?? {}),
  };
  const previousAssetId = currentBranding.logoAssetId ?? null;
  currentBranding.logoAssetId = null;
  shop.documentBranding = currentBranding;
  shop.logoUrl = null;
  await shop.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'SHOP_DOCUMENT_SETTINGS_LOGO_REMOVED',
    entityType: 'Shop',
    entityId: String(shop._id),
    metadata: { previousLogoAssetId: previousAssetId },
  });

  return resolveShopDocumentSettings(
    shop.toJSON() as unknown as Record<string, unknown>,
    null
  );
}

export function normalizeAssetBuffer(rawData: unknown): Buffer | null {
  if (!rawData) return null;
  if (Buffer.isBuffer(rawData)) return rawData;
  if (
    typeof rawData === 'object' &&
    rawData !== null &&
    'buffer' in rawData &&
    rawData.buffer
  ) {
    const inner = (rawData as { buffer: unknown }).buffer;
    if (Buffer.isBuffer(inner)) return inner;
    if (inner instanceof Uint8Array) return Buffer.from(inner);
  }
  if (rawData instanceof Uint8Array) {
    return Buffer.from(rawData);
  }
  return null;
}

export async function getShopLogoAssetForTenant(
  shopId: Types.ObjectId | string,
  assetId?: string
): Promise<{
  id: string;
  buffer: Buffer;
  mimeType: 'image/png' | 'image/jpeg';
  sha256: string;
}> {
  const asset = assetId
    ? await ShopLogoAssetModel.findOne({ _id: assetId, shopId }).lean()
    : await ShopLogoAssetModel.findOne({
        shopId,
        status: SHOP_LOGO_ASSET_STATUS.ACTIVE,
      })
        .sort({ createdAt: -1 })
        .lean();

  if (!asset) {
    throw new AppError(404, 'LOGO_ASSET_NOT_FOUND', 'Shop logo was not found.');
  }

  const buffer = normalizeAssetBuffer(asset.data);
  if (!buffer || buffer.length === 0) {
    throw new AppError(404, 'LOGO_ASSET_NOT_FOUND', 'Shop logo data is unavailable.');
  }

  return {
    id: String(asset._id),
    buffer,
    mimeType: asset.mimeType,
    sha256: asset.sha256,
  };
}
