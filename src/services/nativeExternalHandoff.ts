import { AppLauncher } from '@capacitor/app-launcher';
import { Browser } from '@capacitor/browser';
import { isNativeCapacitorPlatform } from './apiConfig';

const UPI_HANDLE_RE =
  /^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]@[a-z0-9][a-z0-9.-]{0,62}[a-z0-9]$/;
const WHATSAPP_NUMBER_RE = /^[1-9]\d{6,14}$/;
const MAX_WHATSAPP_MESSAGE_LEN = 2_000;
const ALLOWED_UPI_PARAMS = new Set(['pa', 'pn', 'cu']);

export interface UpiValidationResult {
  valid: boolean;
  normalizedUri: string | null;
  pa: string | null;
  pn: string | null;
  cu: 'INR' | null;
  reason?: string;
}

export type ExternalHandoffOutcome =
  | { status: 'opened'; unverifiedPayment?: true }
  | { status: 'unavailable'; reason: string }
  | { status: 'invalid'; reason: string };

function isSafePayeeHandle(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length < 5 || normalized.length > 100) {
    return false;
  }
  const parts = normalized.split('@');
  if (parts.length !== 2) return false;
  const [handle, psp] = parts;
  if (!handle || !psp) return false;
  if (handle.includes('..') || psp.includes('..')) return false;
  if (!/[a-z]/.test(psp)) return false;
  return UPI_HANDLE_RE.test(normalized);
}

function hasUnsafeControlOrMarkup(value: string): boolean {
  return (
    /[\x00-\x1f\x7f<>]/.test(value) ||
    /javascript\s*:|vbscript\s*:|data\s*:/i.test(value)
  );
}

/**
 * Strictly validates a fixed shop UPI payment URI.
 * - Requires scheme upi://pay?
 * - Requires valid pa (UPI ID) and cu=INR
 * - Preserves sanitized pn (payee name)
 * - Strictly rejects am (amount), unknown params, or unsafe characters
 *
 * Opening a UPI app NEVER verifies payment or records any ledger entry.
 */
export function validateUpiPayUri(
  rawUri: string | null | undefined
): UpiValidationResult {
  if (typeof rawUri !== 'string') {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'EMPTY_URI',
    };
  }

  const trimmed = rawUri.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'EMPTY_URI',
    };
  }
  if (hasUnsafeControlOrMarkup(trimmed)) {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'UNSAFE_URI',
    };
  }

  if (!/^upi:\/\/pay\?/i.test(trimmed)) {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'INVALID_SCHEME',
    };
  }

  const queryPart = trimmed.slice('upi://pay?'.length);
  const params = new URLSearchParams(queryPart);

  // Reject amount (am) or any unexpected/injected parameters.
  for (const key of params.keys()) {
    const lowerKey = key.toLowerCase();
    if (lowerKey === 'am') {
      return {
        valid: false,
        normalizedUri: null,
        pa: null,
        pn: null,
        cu: null,
        reason: 'AMOUNT_PARAM_FORBIDDEN',
      };
    }
    if (!ALLOWED_UPI_PARAMS.has(lowerKey)) {
      return {
        valid: false,
        normalizedUri: null,
        pa: null,
        pn: null,
        cu: null,
        reason: 'UNSUPPORTED_UPI_PARAM',
      };
    }
  }

  const rawPa = (params.get('pa') ?? '').trim().toLowerCase();
  if (!isSafePayeeHandle(rawPa)) {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'INVALID_PAYEE_ADDRESS',
    };
  }

  const rawCu = (params.get('cu') ?? '').trim().toUpperCase();
  if (rawCu !== 'INR') {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'INVALID_CURRENCY',
    };
  }

  const rawPn = (params.get('pn') ?? '').trim().slice(0, 120);
  if (rawPn && hasUnsafeControlOrMarkup(rawPn)) {
    return {
      valid: false,
      normalizedUri: null,
      pa: null,
      pn: null,
      cu: null,
      reason: 'UNSAFE_PAYEE_NAME',
    };
  }

  const rebuilt = new URLSearchParams();
  rebuilt.set('pa', rawPa);
  if (rawPn) {
    rebuilt.set('pn', rawPn);
  }
  rebuilt.set('cu', 'INR');

  return {
    valid: true,
    normalizedUri: `upi://pay?${rebuilt.toString()}`,
    pa: rawPa,
    pn: rawPn || null,
    cu: 'INR',
  };
}

/**
 * Opens a compatible UPI app on Android via AppLauncher using a validated fixed upi://pay URI.
 * Never treats app return, intent result, or cancellation as a verified payment.
 */
export async function openUpiAppSafely(
  rawUri: string | null | undefined
): Promise<ExternalHandoffOutcome> {
  const validated = validateUpiPayUri(rawUri);
  if (!validated.valid || !validated.normalizedUri) {
    return {
      status: 'invalid',
      reason: validated.reason ?? 'INVALID_UPI_URI',
    };
  }

  if (!isNativeCapacitorPlatform()) {
    if (typeof window !== 'undefined') {
      const anchor = document.createElement('a');
      anchor.href = validated.normalizedUri;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      return { status: 'opened', unverifiedPayment: true };
    }
    return { status: 'unavailable', reason: 'NO_WINDOW' };
  }

  try {
    const res = await AppLauncher.openUrl({ url: validated.normalizedUri });
    if (res.completed) {
      return { status: 'opened', unverifiedPayment: true };
    }
    return { status: 'unavailable', reason: 'NO_UPI_APP' };
  } catch {
    return { status: 'unavailable', reason: 'NO_UPI_APP' };
  }
}

/**
 * Validates and builds a https://wa.me/ conversation link using normalized digits.
 * Never sends messages automatically or confirms delivery.
 */
export function buildValidatedWhatsAppUrl(
  internationalNumber: string | null | undefined,
  message: string
): string | null {
  if (
    !internationalNumber ||
    !WHATSAPP_NUMBER_RE.test(internationalNumber.trim())
  ) {
    return null;
  }
  const trimmed = message.trim().slice(0, MAX_WHATSAPP_MESSAGE_LEN);
  if (!trimmed) return null;
  return `https://wa.me/${internationalNumber.trim()}?text=${encodeURIComponent(
    trimmed
  )}`;
}

export function isValidWhatsAppHttpsUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'wa.me') {
      return false;
    }
    const digits = parsed.pathname.replace(/^\//, '');
    return WHATSAPP_NUMBER_RE.test(digits) && Boolean(parsed.searchParams.get('text'));
  } catch {
    return false;
  }
}

/**
 * Opens a prefilled WhatsApp conversation safely outside the authenticated WebView.
 * Provides a graceful unavailable fallback when WhatsApp is not installed.
 */
export async function openWhatsAppConversationSafely(
  rawUrl: string | null | undefined
): Promise<ExternalHandoffOutcome> {
  if (!rawUrl || !isValidWhatsAppHttpsUrl(rawUrl)) {
    return { status: 'invalid', reason: 'INVALID_WHATSAPP_URL' };
  }

  if (!isNativeCapacitorPlatform()) {
    if (typeof window !== 'undefined') {
      const anchor = document.createElement('a');
      anchor.href = rawUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      return { status: 'opened' };
    }
    return { status: 'unavailable', reason: 'NO_WINDOW' };
  }

  try {
    const res = await AppLauncher.openUrl({ url: rawUrl });
    if (res.completed) {
      return { status: 'opened' };
    }
  } catch {
    // Fall through to system browser handoff for validated https://wa.me link
  }

  try {
    await Browser.open({ url: rawUrl });
    return { status: 'opened' };
  } catch {
    return { status: 'unavailable', reason: 'WHATSAPP_UNAVAILABLE' };
  }
}
