const SENSITIVE_KEY_PATTERN =
  /password|token|secret|hash|uri|cookie|authorization|jwt|credential/i;

export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!input) return {};

  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      continue;
    }

    if (Array.isArray(value)) {
      output[key] = value.map((item) =>
        typeof item === 'object' && item !== null
          ? sanitizeAuditMetadata(item as Record<string, unknown>)
          : item
      );
    } else if (
      typeof value === 'object' &&
      value !== null &&
      !(value instanceof Date)
    ) {
      output[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else {
      output[key] = value;
    }
  }
  return output;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(mobile: string): boolean {
  const normalized = normalizeMobile(mobile);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Strip NUL bytes and normalize CRLF inside cell values
  const cleaned = raw.replace(/\0/g, '').replace(/\r\n/g, '\n');
  // Spreadsheet formula injection protection:
  // Prefix values starting with =, +, -, @, tab, or CR (even after leading spaces/control chars) with a single quote.
  const trimmedLeading = cleaned.replace(
    /^[\s\x00-\x1F\x7F\u00A0\u2000-\u200F\u2028-\u202F\u205F\u3000\uFEFF]+/,
    ''
  );
  const needsFormulaGuard =
    /^[=+\-@\t\r]/.test(cleaned) || /^[=+\-@\t\r]/.test(trimmedLeading);
  const guarded = needsFormulaGuard ? `'${cleaned}` : cleaned;
  if (/[",\n\r]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}

export function hasDollarKey(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(hasDollarKey);
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, nested] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        return true;
      }
      if (hasDollarKey(nested)) {
        return true;
      }
    }
  }
  return false;
}

