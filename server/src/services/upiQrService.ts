import QRCode from 'qrcode';
import type { IShopDocumentBranding } from '../models/Shop.ts';

export const UPI_OWNERSHIP_DISCLAIMER =
  'Valid UPI ID format does not confirm bank account ownership. Always verify actual receipt of funds before recording customer payments.';

export const MAX_UPI_ID_LENGTH = 100;
export const MAX_UPI_DISPLAY_NAME_LENGTH = 120;
export const MAX_PAYMENT_INSTRUCTIONS_LENGTH = 500;

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const UNSAFE_HTML_SCRIPT_RE =
  /[<>'"]|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i;

const UPI_HANDLE_RE = /^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$/;
const UPI_PSP_RE = /^[a-z0-9][a-z0-9.-]{0,62}[a-z0-9]$/;

export interface UpiIdValidationResult {
  valid: boolean;
  normalized: string | null;
  reason?: string;
}

export interface ResolvedShopUpiSettings {
  enableUpiQr: boolean;
  upiId: string | null;
  upiDisplayName: string | null;
  effectivePayeeName: string;
  showUpiQrOnInvoices: boolean;
  bankPaymentInstructions: string | null;
  isUpiConfigValid: boolean;
  upiValidationError: string | null;
  upiPaymentUri: string | null;
  upiOwnershipDisclaimer: string;
}

export function hasSafePlainText(value: string): boolean {
  if (CONTROL_CHAR_RE.test(value)) return false;
  if (UNSAFE_HTML_SCRIPT_RE.test(value)) return false;
  return true;
}

export function normalizeUpiId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateUpiId(raw: unknown): UpiIdValidationResult {
  const normalized = normalizeUpiId(raw);
  if (!normalized) {
    return {
      valid: false,
      normalized: null,
      reason: 'UPI ID is required.',
    };
  }

  if (normalized.length < 5 || normalized.length > MAX_UPI_ID_LENGTH) {
    return {
      valid: false,
      normalized,
      reason: `UPI ID must be between 5 and ${MAX_UPI_ID_LENGTH} characters.`,
    };
  }

  if (
    CONTROL_CHAR_RE.test(normalized) ||
    /\s/.test(normalized) ||
    /[<>'"\\/?&=;]/.test(normalized)
  ) {
    return {
      valid: false,
      normalized,
      reason: 'UPI ID contains invalid characters or whitespace.',
    };
  }

  const parts = normalized.split('@');
  if (parts.length !== 2) {
    return {
      valid: false,
      normalized,
      reason: 'UPI ID must follow handle@bank format (for example, dairyshop@okicici).',
    };
  }

  const [handle, psp] = parts;
  if (!handle || !psp) {
    return {
      valid: false,
      normalized,
      reason: 'UPI ID must include both a user handle and a bank/PSP handle around @.',
    };
  }

  if (
    !UPI_HANDLE_RE.test(handle) ||
    handle.includes('..') ||
    !UPI_PSP_RE.test(psp) ||
    psp.includes('..') ||
    !/[a-z]/.test(psp)
  ) {
    return {
      valid: false,
      normalized,
      reason:
        'Enter a valid UPI ID using letters, numbers, dots, underscores, or hyphens (for example, kaveridairy@okhdfcbank).',
    };
  }

  return {
    valid: true,
    normalized,
  };
}

export function isValidUpiId(raw: unknown): boolean {
  return validateUpiId(raw).valid;
}

export function buildFixedUpiPaymentUri(input: {
  upiId: unknown;
  payeeName: unknown;
}): string | null {
  const upiCheck = validateUpiId(input.upiId);
  if (!upiCheck.valid || !upiCheck.normalized) {
    return null;
  }

  if (typeof input.payeeName !== 'string') {
    return null;
  }

  const cleanPayee = input.payeeName
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_UPI_DISPLAY_NAME_LENGTH);
  if (!cleanPayee || !hasSafePlainText(cleanPayee)) {
    return null;
  }

  // Fixed shop UPI deep-link URI strictly omitting any `am` amount parameter
  return `upi://pay?pa=${encodeURIComponent(
    upiCheck.normalized
  )}&pn=${encodeURIComponent(cleanPayee)}&cu=INR`;
}

export function resolveShopUpiSettings(
  shop: Record<string, unknown>,
  displayNameOverride?: string | null
): ResolvedShopUpiSettings {
  const branding = (shop.documentBranding ?? {}) as IShopDocumentBranding;

  const normalizedUpiId = normalizeUpiId(shop.upiId);
  const upiValidation = normalizedUpiId
    ? validateUpiId(normalizedUpiId)
    : { valid: false, normalized: null, reason: 'UPI ID is not configured.' };

  const rawPayee =
    typeof shop.upiDisplayName === 'string' && shop.upiDisplayName.trim()
      ? shop.upiDisplayName.replace(/\s+/g, ' ').trim()
      : null;

  const fallbackShopName =
    typeof displayNameOverride === 'string' && displayNameOverride.trim()
      ? displayNameOverride.replace(/\s+/g, ' ').trim()
      : typeof branding.displayName === 'string' && branding.displayName.trim()
      ? branding.displayName.replace(/\s+/g, ' ').trim()
      : typeof shop.shopName === 'string' && shop.shopName.trim()
      ? shop.shopName.replace(/\s+/g, ' ').trim()
      : 'Dairy Shop';

  const effectivePayeeName = (rawPayee ?? fallbackShopName).slice(
    0,
    MAX_UPI_DISPLAY_NAME_LENGTH
  );

  const enableUpiQr = branding.enableUpiQr === true;
  const showUpiQrOnInvoices = branding.showUpiQrOnInvoices !== false;
  const bankPaymentInstructions =
    typeof shop.bankPaymentInstructions === 'string' &&
    shop.bankPaymentInstructions.trim()
      ? shop.bankPaymentInstructions.trim()
      : null;

  const isUpiConfigValid = Boolean(
    upiValidation.valid &&
      upiValidation.normalized &&
      effectivePayeeName.length > 0 &&
      hasSafePlainText(effectivePayeeName)
  );

  const upiPaymentUri =
    enableUpiQr && isUpiConfigValid
      ? buildFixedUpiPaymentUri({
          upiId: upiValidation.normalized,
          payeeName: effectivePayeeName,
        })
      : null;

  return {
    enableUpiQr,
    upiId: upiValidation.normalized,
    upiDisplayName: rawPayee,
    effectivePayeeName,
    showUpiQrOnInvoices,
    bankPaymentInstructions,
    isUpiConfigValid,
    upiValidationError: upiValidation.valid
      ? null
      : upiValidation.reason ?? 'Invalid UPI ID.',
    upiPaymentUri,
    upiOwnershipDisclaimer: UPI_OWNERSHIP_DISCLAIMER,
  };
}

function assertSafeFixedUpiUri(uri: string): void {
  if (!uri.startsWith('upi://pay?')) {
    throw new Error('Invalid UPI payment URI scheme.');
  }
  const parsed = new URL(uri.replace(/^upi:\/\//i, 'https://'));
  if (parsed.searchParams.has('am')) {
    throw new Error('Dynamic amount parameter is not permitted in fixed shop UPI QR.');
  }
  if (
    !parsed.searchParams.get('pa') ||
    !parsed.searchParams.get('pn') ||
    parsed.searchParams.get('cu') !== 'INR'
  ) {
    throw new Error('UPI URI is missing required pa, pn, or cu=INR parameters.');
  }
}

export async function generateFixedUpiQrPngBuffer(
  upiPaymentUri: string,
  sizePx = 320
): Promise<Buffer> {
  assertSafeFixedUpiUri(upiPaymentUri);
  return QRCode.toBuffer(upiPaymentUri, {
    type: 'png',
    errorCorrectionLevel: 'M',
    margin: 2,
    width: sizePx,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
}

export async function generateFixedUpiQrDataUrl(
  upiPaymentUri: string,
  sizePx = 280
): Promise<string> {
  assertSafeFixedUpiUri(upiPaymentUri);
  return QRCode.toDataURL(upiPaymentUri, {
    type: 'image/png',
    errorCorrectionLevel: 'M',
    margin: 2,
    width: sizePx,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
}
