const APPROVED_EXTERNAL_PROTOCOLS = new Set(['https:', 'tel:', 'mailto:']);

export interface ExternalUrlValidationResult {
  allowed: boolean;
  normalizedUrl: string | null;
  protocol: string | null;
  reason?: string;
}

/**
 * Validates external navigation URLs before leaving the DailyDoodh app.
 * Permits only HTTPS, telephone, and mailto links; strictly blocks javascript:,
 * data:, file:, intent:, cleartext http:, and embedded credentials.
 */
export function validateExternalNavigationUrl(
  rawUrl: string | null | undefined
): ExternalUrlValidationResult {
  if (typeof rawUrl !== 'string') {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol: null,
      reason: 'EMPTY_URL',
    };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol: null,
      reason: 'EMPTY_URL',
    };
  }

  // Block protocol-relative links (//evil.example)
  if (trimmed.startsWith('//')) {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol: null,
      reason: 'PROTOCOL_RELATIVE_BLOCKED',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol: null,
      reason: 'INVALID_URL',
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (!APPROVED_EXTERNAL_PROTOCOLS.has(protocol)) {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol,
      reason: 'DISALLOWED_PROTOCOL',
    };
  }

  if (protocol === 'https:' && (parsed.username || parsed.password)) {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol,
      reason: 'EMBEDDED_CREDENTIALS_BLOCKED',
    };
  }

  if (protocol === 'tel:' && !/^\+?[\d\s\-().]{3,24}$/.test(parsed.pathname)) {
    return {
      allowed: false,
      normalizedUrl: null,
      protocol,
      reason: 'INVALID_TEL_NUMBER',
    };
  }

  return {
    allowed: true,
    normalizedUrl: parsed.href,
    protocol,
  };
}

/**
 * Keeps the authenticated WebView strictly on its own origin.
 */
export function isSameAppOrigin(
  targetUrl: string,
  appOrigin: string
): boolean {
  try {
    const target = new URL(targetUrl, appOrigin);
    const app = new URL(appOrigin);
    return target.origin === app.origin;
  } catch {
    return false;
  }
}

/**
 * Opens an approved external URL safely outside the authenticated WebView.
 */
export function openSafeExternalUrl(rawUrl: string): boolean {
  const result = validateExternalNavigationUrl(rawUrl);
  if (!result.allowed || !result.normalizedUrl || typeof window === 'undefined') {
    return false;
  }
  const anchor = document.createElement('a');
  anchor.href = result.normalizedUrl;
  if (result.protocol === 'https:') {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer external';
  }
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}
