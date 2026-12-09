export function formatPaiseToInr(paise: number): string {
  if (typeof paise !== 'number' || !Number.isFinite(paise)) return '—';
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatIstDate(
  isoDate: string | null | undefined,
  withTime = false
): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime
      ? {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }
      : {}),
  }).format(date);
}

export function formatMobileDisplay(mobile: string | null | undefined): string {
  if (!mobile) return '—';
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile;
}

export function normalizeIndianDigits(mobile: string | null | undefined): string | null {
  if (!mobile) return null;
  let digits = mobile.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function buildTelHref(mobile: string | null | undefined): string | null {
  const digits = normalizeIndianDigits(mobile);
  return digits ? `tel:+91${digits}` : null;
}

export function buildWhatsAppHref(mobile: string | null | undefined): string | null {
  const digits = normalizeIndianDigits(mobile);
  return digits ? `https://wa.me/91${digits}` : null;
}

export function buildSafeMapDirectionsHref(params: {
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
}): string | null {
  if (
    typeof params.latitude === 'number' &&
    typeof params.longitude === 'number' &&
    Number.isFinite(params.latitude) &&
    Number.isFinite(params.longitude) &&
    params.latitude >= -90 &&
    params.latitude <= 90 &&
    params.longitude >= -180 &&
    params.longitude <= 180
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${params.latitude},${params.longitude}`
    )}`;
  }
  const addr = params.address?.trim();
  if (addr) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
  }
  return null;
}

export function getTodayIstIsoDate(): string {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback below if browser Intl fails
  }
  const shifted = new Date(now.getTime() + 330 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

export function getCurrentIstMonth(): string {
  return getTodayIstIsoDate().slice(0, 7);
}

export function formatQuantityWithUnit(
  quantityBase: number,
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET',
  displayUnit?: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET'
): string {
  if (!Number.isFinite(quantityBase)) return '—';
  const unit = displayUnit ?? baseUnit;
  if (baseUnit === 'ML') {
    if (unit === 'LITRE' || quantityBase >= 1000) {
      const litres = quantityBase / 1000;
      const formatted = Number.isInteger(litres)
        ? String(litres)
        : litres.toFixed(3).replace(/\.?0+$/, '');
      return `${formatted} L`;
    }
    return `${quantityBase} ml`;
  }
  if (baseUnit === 'GRAM') {
    if (unit === 'KG' || quantityBase >= 1000) {
      const kgs = quantityBase / 1000;
      const formatted = Number.isInteger(kgs)
        ? String(kgs)
        : kgs.toFixed(3).replace(/\.?0+$/, '');
      return `${formatted} kg`;
    }
    return `${quantityBase} g`;
  }
  if (baseUnit === 'PIECE') {
    return `${quantityBase} ${quantityBase === 1 ? 'pc' : 'pcs'}`;
  }
  return `${quantityBase} ${quantityBase === 1 ? 'pkt' : 'pkts'}`;
}

export function formatPricingUnitLabel(
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET'
): string {
  if (baseUnit === 'ML') return 'litre (1000 ml)';
  if (baseUnit === 'GRAM') return 'kg (1000 g)';
  if (baseUnit === 'PIECE') return 'piece';
  return 'packet';
}

export function formatRatePerUnit(
  pricePaise: number,
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET'
): string {
  const unitShort =
    baseUnit === 'ML'
      ? 'L'
      : baseUnit === 'GRAM'
      ? 'kg'
      : baseUnit === 'PIECE'
      ? 'pc'
      : 'pkt';
  return `${formatPaiseToInr(pricePaise)}/${unitShort}`;
}

export function parseDecimalQuantityToBase(
  rawInput: string,
  inputUnit: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET'
): { ok: true; quantityBase: number } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Quantity is required.' };
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: false, error: 'Enter a valid positive number.' };
  }

  if (inputUnit === 'LITRE' || inputUnit === 'KG') {
    const [wholePart, fracPart = ''] = trimmed.split('.');
    if (fracPart.length > 3) {
      return {
        ok: false,
        error: `Use at most 3 decimal places for ${inputUnit === 'LITRE' ? 'litres' : 'kilograms'} (e.g., 1.5 or 0.25).`,
      };
    }
    const base = Number(wholePart) * 1000 + Number(fracPart.padEnd(3, '0'));
    if (!Number.isSafeInteger(base) || base < 1) {
      return { ok: false, error: 'Quantity must be greater than zero.' };
    }
    return { ok: true, quantityBase: base };
  }

  if (trimmed.includes('.')) {
    return {
      ok: false,
      error: `Enter a whole integer for ${inputUnit.toLowerCase()}.`,
    };
  }
  const intVal = Number(trimmed);
  if (!Number.isSafeInteger(intVal) || intVal < 1) {
    return { ok: false, error: 'Quantity must be a positive whole number.' };
  }
  return { ok: true, quantityBase: intVal };
}

export function parseRupeesInputToPaise(
  rawInput: string
): { ok: true; pricePaise: number } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Rate in ₹ is required.' };
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: false, error: 'Enter a valid positive rupee amount.' };
  }
  const [wholePart, fracPart = ''] = trimmed.split('.');
  if (fracPart.length > 2) {
    return { ok: false, error: 'Enter at most 2 decimal places for paise.' };
  }
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise < 1) {
    return { ok: false, error: 'Rate must be greater than ₹0.' };
  }
  return { ok: true, pricePaise: paise };
}

export function formatFrequencyLabel(
  frequency: string,
  selectedWeekdays?: string[],
  intervalDays?: number | null
): string {
  switch (frequency) {
    case 'DAILY':
      return 'Daily';
    case 'ALTERNATE_DAYS':
      return 'Alternate Days';
    case 'WEEKDAYS':
      return 'Weekdays (Mon–Fri)';
    case 'WEEKENDS':
      return 'Weekends (Sat–Sun)';
    case 'EVERY_N_DAYS':
      return intervalDays ? `Every ${intervalDays} Days` : 'Every N Days';
    case 'SELECTED_WEEKDAYS':
      return selectedWeekdays && selectedWeekdays.length > 0
        ? selectedWeekdays.map((w) => w.slice(0, 3)).join(', ')
        : 'Selected Weekdays';
    default:
      return frequency;
  }
}

export function formatUnitTotalsSummary(
  totals: Array<{ baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET'; totalQuantityBase: number }>
): string {
  if (!totals || totals.length === 0) return '0';
  return totals
    .map((t) =>
      formatQuantityWithUnit(
        t.totalQuantityBase,
        t.baseUnit,
        t.baseUnit === 'ML'
          ? 'LITRE'
          : t.baseUnit === 'GRAM'
          ? 'KG'
          : t.baseUnit
      )
    )
    .join(' + ');
}

export function formatExceptionTypeLabel(type: string): string {
  switch (type) {
    case 'VACATION':
      return 'Vacation';
    case 'SKIP_DELIVERY':
      return 'Skip Delivery';
    case 'QUANTITY_OVERRIDE':
      return 'Quantity Override';
    case 'EXTRA_REQUIREMENT':
      return 'Extra Milk / Planned Extra';
    default:
      return type;
  }
}

export function formatOperationalStateLabel(state: string): string {
  switch (state) {
    case 'UPCOMING':
      return 'Upcoming';
    case 'IN_EFFECT':
      return 'In Effect';
    case 'COMPLETED':
      return 'Completed';
    case 'CANCELLED':
      return 'Cancelled';
    case 'SCHEDULED':
      return 'Scheduled';
    default:
      return state;
  }
}

export function formatLeaveTypeLabel(leaveType: string): string {
  switch (leaveType) {
    case 'PLANNED':
      return 'Planned Leave';
    case 'SICK':
      return 'Sick Leave';
    case 'EMERGENCY':
      return 'Emergency Leave';
    case 'WEEKLY_OFF':
      return 'Weekly Off';
    case 'OTHER':
      return 'Other Leave';
    default:
      return leaveType;
  }
}

export function formatShiftScopeLabel(shift: string): string {
  switch (shift) {
    case 'ALL_SHIFTS':
      return 'All Shifts';
    case 'MORNING':
      return 'Morning Shift';
    case 'EVENING':
      return 'Evening Shift';
    default:
      return shift;
  }
}

export function formatCancellationSourceLabel(
  source: string | null | undefined,
  exceptionType?: string | null
): string {
  if (source === 'SHOP_HOLIDAY') return 'Shop Holiday';
  if (source === 'PLANNED_EXCEPTION') {
    return exceptionType === 'VACATION'
      ? 'Customer Vacation'
      : exceptionType === 'SKIP_DELIVERY'
      ? 'Customer Skip'
      : 'Planned Exception';
  }
  if (source === 'RECONCILIATION') return 'Schedule Reconciliation';
  if (source === 'MANUAL') return 'Manual Cancel';
  return source ? source.replace(/_/g, ' ') : 'Cancelled';
}

export function addDaysToIsoDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getPreviousIstMonth(referenceMonth = getCurrentIstMonth()): string {
  const [y, m] = referenceMonth.split('-').map(Number);
  const prevY = m === 1 ? y - 1 : y;
  const prevM = m === 1 ? 12 : m - 1;
  return `${prevY}-${String(prevM).padStart(2, '0')}`;
}

export function parseNonNegativeRupeesToPaise(
  rawInput: string
): { ok: true; paise: number } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: true, paise: 0 };
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: false, error: 'Enter a valid rupee amount (e.g., 50 or 25.50).' };
  }
  const [wholePart, fracPart = ''] = trimmed.split('.');
  if (fracPart.length > 2) {
    return { ok: false, error: 'Enter at most 2 decimal places for paise.' };
  }
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise < 0) {
    return { ok: false, error: 'Amount cannot be negative.' };
  }
  return { ok: true, paise };
}

export function formatSignedPaiseAccountLabel(netBalancePaise: number): {
  text: string;
  tone: 'due' | 'advance' | 'settled';
} {
  if (netBalancePaise > 0) {
    return { text: `${formatPaiseToInr(netBalancePaise)} Due`, tone: 'due' };
  }
  if (netBalancePaise < 0) {
    return {
      text: `${formatPaiseToInr(Math.abs(netBalancePaise))} Advance`,
      tone: 'advance',
    };
  }
  return { text: 'Settled', tone: 'settled' };
}

export function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'CASH':
      return 'Cash';
    case 'UPI':
      return 'UPI';
    case 'BANK_TRANSFER':
      return 'Bank Transfer';
    case 'CHEQUE':
      return 'Cheque';
    case 'OTHER':
      return 'Other';
    default:
      return method;
  }
}

export function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) {
    return 'Unavailable';
  }
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 1 : 2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDurationSeconds(
  seconds: number | null | undefined
): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return 'Unavailable';
  }
  const s = Math.floor(seconds);
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  if (mins < 60) return `${mins}m ${s % 60}s`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

