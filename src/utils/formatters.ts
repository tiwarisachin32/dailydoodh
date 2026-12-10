import i18n, { getCurrentLocale } from '../i18n';
import type { SupportedLocale } from '../i18n/types';

function resolveIntlLocale(locale?: SupportedLocale): string {
  const active = locale ?? getCurrentLocale();
  return active === 'en-IN' ? 'en-IN' : `${active}-u-nu-latn`;
}

export function formatPaiseToInr(
  paise: number,
  locale?: SupportedLocale
): string {
  if (typeof paise !== 'number' || !Number.isFinite(paise)) return '—';
  const rupees = paise / 100;
  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatIstDate(
  isoDate: string | null | undefined,
  withTime = false,
  locale?: SupportedLocale
): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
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
      return `${formatted} ${i18n.t('common:units.litreShort', { defaultValue: 'L' })}`;
    }
    return `${quantityBase} ${i18n.t('common:units.mlShort', { defaultValue: 'ml' })}`;
  }
  if (baseUnit === 'GRAM') {
    if (unit === 'KG' || quantityBase >= 1000) {
      const kgs = quantityBase / 1000;
      const formatted = Number.isInteger(kgs)
        ? String(kgs)
        : kgs.toFixed(3).replace(/\.?0+$/, '');
      return `${formatted} ${i18n.t('common:units.kgShort', { defaultValue: 'kg' })}`;
    }
    return `${quantityBase} ${i18n.t('common:units.gramShort', { defaultValue: 'g' })}`;
  }
  if (baseUnit === 'PIECE') {
    const unitLabel =
      quantityBase === 1
        ? i18n.t('common:units.pcSingular', { defaultValue: 'pc' })
        : i18n.t('common:units.pcPlural', { defaultValue: 'pcs' });
    return `${quantityBase} ${unitLabel}`;
  }
  const pktLabel =
    quantityBase === 1
      ? i18n.t('common:units.pktSingular', { defaultValue: 'pkt' })
      : i18n.t('common:units.pktPlural', { defaultValue: 'pkts' });
  return `${quantityBase} ${pktLabel}`;
}

export function formatPricingUnitLabel(
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET'
): string {
  if (baseUnit === 'ML') {
    return i18n.t('common:units.litreLong', { defaultValue: 'litre (1000 ml)' });
  }
  if (baseUnit === 'GRAM') {
    return i18n.t('common:units.kgLong', { defaultValue: 'kg (1000 g)' });
  }
  if (baseUnit === 'PIECE') {
    return i18n.t('common:units.pieceLong', { defaultValue: 'piece' });
  }
  return i18n.t('common:units.packetLong', { defaultValue: 'packet' });
}

export function formatRatePerUnit(
  pricePaise: number,
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET'
): string {
  const unitShort =
    baseUnit === 'ML'
      ? i18n.t('common:units.litreShort', { defaultValue: 'L' })
      : baseUnit === 'GRAM'
      ? i18n.t('common:units.kgShort', { defaultValue: 'kg' })
      : baseUnit === 'PIECE'
      ? i18n.t('common:units.pcSingular', { defaultValue: 'pc' })
      : i18n.t('common:units.pktSingular', { defaultValue: 'pkt' });
  return `${formatPaiseToInr(pricePaise)}/${unitShort}`;
}

export function parseDecimalQuantityToBase(
  rawInput: string,
  inputUnit: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET'
): { ok: true; quantityBase: number } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: i18n.t('common:validation.quantityRequired', {
        defaultValue: 'Quantity is required.',
      }),
    };
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: i18n.t('common:validation.validPositiveNumber', {
        defaultValue: 'Enter a valid positive number.',
      }),
    };
  }

  if (inputUnit === 'LITRE' || inputUnit === 'KG') {
    const [wholePart, fracPart = ''] = trimmed.split('.');
    if (fracPart.length > 3) {
      const unitWord =
        inputUnit === 'LITRE'
          ? i18n.t('common:units.unitWordLitre', { defaultValue: 'litres' })
          : i18n.t('common:units.unitWordKg', { defaultValue: 'kilograms' });
      return {
        ok: false,
        error: i18n.t('common:validation.max3DecimalPlaces', {
          unit: unitWord,
          defaultValue: `Use at most 3 decimal places for ${unitWord} (e.g., 1.5 or 0.25).`,
        }),
      };
    }
    const base = Number(wholePart) * 1000 + Number(fracPart.padEnd(3, '0'));
    if (!Number.isSafeInteger(base) || base < 1) {
      return {
        ok: false,
        error: i18n.t('common:validation.quantityGreaterThanZero', {
          defaultValue: 'Quantity must be greater than zero.',
        }),
      };
    }
    return { ok: true, quantityBase: base };
  }

  if (trimmed.includes('.')) {
    const unitKey =
      inputUnit === 'ML'
        ? 'common:units.unitWordMl'
        : inputUnit === 'GRAM'
        ? 'common:units.unitWordGram'
        : inputUnit === 'PIECE'
        ? 'common:units.unitWordPiece'
        : 'common:units.unitWordPacket';
    const unitWord = i18n.t(unitKey, { defaultValue: inputUnit.toLowerCase() });
    return {
      ok: false,
      error: i18n.t('common:validation.wholeIntegerForUnit', {
        unit: unitWord,
        defaultValue: `Enter a whole integer for ${unitWord}.`,
      }),
    };
  }
  const intVal = Number(trimmed);
  if (!Number.isSafeInteger(intVal) || intVal < 1) {
    return {
      ok: false,
      error: i18n.t('common:validation.quantityPositiveInteger', {
        defaultValue: 'Quantity must be a positive whole number.',
      }),
    };
  }
  return { ok: true, quantityBase: intVal };
}

export function parseRupeesInputToPaise(
  rawInput: string
): { ok: true; pricePaise: number } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: i18n.t('common:validation.rateRequired', {
        defaultValue: 'Rate in ₹ is required.',
      }),
    };
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: i18n.t('common:validation.validPositiveRupee', {
        defaultValue: 'Enter a valid positive rupee amount.',
      }),
    };
  }
  const [wholePart, fracPart = ''] = trimmed.split('.');
  if (fracPart.length > 2) {
    return {
      ok: false,
      error: i18n.t('common:validation.max2DecimalPlacesPaise', {
        defaultValue: 'Enter at most 2 decimal places for paise.',
      }),
    };
  }
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise < 1) {
    return {
      ok: false,
      error: i18n.t('common:validation.rateGreaterThanZero', {
        defaultValue: 'Rate must be greater than ₹0.',
      }),
    };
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
      return i18n.t('common:frequencies.DAILY', { defaultValue: 'Daily' });
    case 'ALTERNATE_DAYS':
      return i18n.t('common:frequencies.ALTERNATE_DAYS', {
        defaultValue: 'Alternate Days',
      });
    case 'WEEKDAYS':
      return i18n.t('common:frequencies.WEEKDAYS', {
        defaultValue: 'Weekdays (Mon–Fri)',
      });
    case 'WEEKENDS':
      return i18n.t('common:frequencies.WEEKENDS', {
        defaultValue: 'Weekends (Sat–Sun)',
      });
    case 'EVERY_N_DAYS':
      return intervalDays
        ? i18n.t('common:frequencies.EVERY_N_DAYS', {
            count: intervalDays,
            defaultValue: `Every ${intervalDays} Days`,
          })
        : i18n.t('common:frequencies.EVERY_N_DAYS_GENERIC', {
            defaultValue: 'Every N Days',
          });
    case 'SELECTED_WEEKDAYS':
      return selectedWeekdays && selectedWeekdays.length > 0
        ? selectedWeekdays
            .map((w) => {
              const code = w.slice(0, 3).toUpperCase();
              return i18n.t(`common:weekdaysShort.${code}`, {
                defaultValue: w.slice(0, 3),
              });
            })
            .join(', ')
        : i18n.t('common:frequencies.SELECTED_WEEKDAYS', {
            defaultValue: 'Selected Weekdays',
          });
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
      return i18n.t('common:exceptionTypes.VACATION', { defaultValue: 'Vacation' });
    case 'SKIP_DELIVERY':
      return i18n.t('common:exceptionTypes.SKIP_DELIVERY', {
        defaultValue: 'Skip Delivery',
      });
    case 'QUANTITY_OVERRIDE':
      return i18n.t('common:exceptionTypes.QUANTITY_OVERRIDE', {
        defaultValue: 'Quantity Override',
      });
    case 'EXTRA_REQUIREMENT':
      return i18n.t('common:exceptionTypes.EXTRA_REQUIREMENT', {
        defaultValue: 'Extra Milk / Planned Extra',
      });
    default:
      return type;
  }
}

export function formatOperationalStateLabel(state: string): string {
  switch (state) {
    case 'UPCOMING':
      return i18n.t('common:status.UPCOMING', { defaultValue: 'Upcoming' });
    case 'IN_EFFECT':
      return i18n.t('common:status.IN_EFFECT', { defaultValue: 'In Effect' });
    case 'COMPLETED':
      return i18n.t('common:status.COMPLETED', { defaultValue: 'Completed' });
    case 'CANCELLED':
      return i18n.t('common:status.CANCELLED', { defaultValue: 'Cancelled' });
    case 'SCHEDULED':
      return i18n.t('common:status.SCHEDULED', { defaultValue: 'Scheduled' });
    default:
      return state;
  }
}

export function formatLeaveTypeLabel(leaveType: string): string {
  switch (leaveType) {
    case 'PLANNED':
      return i18n.t('common:leaveTypes.PLANNED', { defaultValue: 'Planned Leave' });
    case 'SICK':
      return i18n.t('common:leaveTypes.SICK', { defaultValue: 'Sick Leave' });
    case 'EMERGENCY':
      return i18n.t('common:leaveTypes.EMERGENCY', {
        defaultValue: 'Emergency Leave',
      });
    case 'WEEKLY_OFF':
      return i18n.t('common:leaveTypes.WEEKLY_OFF', { defaultValue: 'Weekly Off' });
    case 'OTHER':
      return i18n.t('common:leaveTypes.OTHER', { defaultValue: 'Other Leave' });
    default:
      return leaveType;
  }
}

export function formatShiftScopeLabel(shift: string): string {
  switch (shift) {
    case 'ALL_SHIFTS':
      return i18n.t('common:shifts.ALL_SHIFTS', { defaultValue: 'All Shifts' });
    case 'MORNING':
      return i18n.t('common:shifts.MORNING', { defaultValue: 'Morning Shift' });
    case 'EVENING':
      return i18n.t('common:shifts.EVENING', { defaultValue: 'Evening Shift' });
    default:
      return shift;
  }
}

export function formatCancellationSourceLabel(
  source: string | null | undefined,
  exceptionType?: string | null
): string {
  if (source === 'SHOP_HOLIDAY') {
    return i18n.t('common:cancellationSources.SHOP_HOLIDAY', {
      defaultValue: 'Shop Holiday',
    });
  }
  if (source === 'PLANNED_EXCEPTION') {
    return exceptionType === 'VACATION'
      ? i18n.t('common:cancellationSources.CUSTOMER_VACATION', {
          defaultValue: 'Customer Vacation',
        })
      : exceptionType === 'SKIP_DELIVERY'
      ? i18n.t('common:cancellationSources.CUSTOMER_SKIP', {
          defaultValue: 'Customer Skip',
        })
      : i18n.t('common:cancellationSources.PLANNED_EXCEPTION', {
          defaultValue: 'Planned Exception',
        });
  }
  if (source === 'RECONCILIATION') {
    return i18n.t('common:cancellationSources.RECONCILIATION', {
      defaultValue: 'Schedule Reconciliation',
    });
  }
  if (source === 'MANUAL') {
    return i18n.t('common:cancellationSources.MANUAL', {
      defaultValue: 'Manual Cancel',
    });
  }
  return source
    ? source.replace(/_/g, ' ')
    : i18n.t('common:cancellationSources.CANCELLED', { defaultValue: 'Cancelled' });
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
    return {
      ok: false,
      error: i18n.t('common:validation.validRupeeAmount', {
        defaultValue: 'Enter a valid rupee amount (e.g., 50 or 25.50).',
      }),
    };
  }
  const [wholePart, fracPart = ''] = trimmed.split('.');
  if (fracPart.length > 2) {
    return {
      ok: false,
      error: i18n.t('common:validation.max2DecimalPlacesPaise', {
        defaultValue: 'Enter at most 2 decimal places for paise.',
      }),
    };
  }
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise < 0) {
    return {
      ok: false,
      error: i18n.t('common:validation.amountCannotBeNegative', {
        defaultValue: 'Amount cannot be negative.',
      }),
    };
  }
  return { ok: true, paise };
}

export function formatSignedPaiseAccountLabel(netBalancePaise: number): {
  text: string;
  tone: 'due' | 'advance' | 'settled';
} {
  if (netBalancePaise > 0) {
    const amount = formatPaiseToInr(netBalancePaise);
    return {
      text: i18n.t('common:accountBalance.dueAmount', {
        amount,
        defaultValue: `${amount} Due`,
      }),
      tone: 'due',
    };
  }
  if (netBalancePaise < 0) {
    const amount = formatPaiseToInr(Math.abs(netBalancePaise));
    return {
      text: i18n.t('common:accountBalance.advanceAmount', {
        amount,
        defaultValue: `${amount} Advance`,
      }),
      tone: 'advance',
    };
  }
  return {
    text: i18n.t('common:accountBalance.settled', { defaultValue: 'Settled' }),
    tone: 'settled',
  };
}

export function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'CASH':
      return i18n.t('common:paymentMethods.CASH', { defaultValue: 'Cash' });
    case 'UPI':
      return i18n.t('common:paymentMethods.UPI', { defaultValue: 'UPI' });
    case 'BANK_TRANSFER':
      return i18n.t('common:paymentMethods.BANK_TRANSFER', {
        defaultValue: 'Bank Transfer',
      });
    case 'CHEQUE':
      return i18n.t('common:paymentMethods.CHEQUE', { defaultValue: 'Cheque' });
    case 'OTHER':
      return i18n.t('common:paymentMethods.OTHER', { defaultValue: 'Other' });
    default:
      return method;
  }
}

export function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) {
    return i18n.t('common:actions.unavailable', { defaultValue: 'Unavailable' });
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
    return i18n.t('common:actions.unavailable', { defaultValue: 'Unavailable' });
  }
  const s = Math.floor(seconds);
  if (s < 60) {
    return i18n.t('common:duration.secondsShort', { s, defaultValue: `${s}s` });
  }
  const mins = Math.floor(s / 60);
  if (mins < 60) {
    return i18n.t('common:duration.minutesSeconds', {
      m: mins,
      s: s % 60,
      defaultValue: `${mins}m ${s % 60}s`,
    });
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return i18n.t('common:duration.hoursMinutes', {
      h: hours,
      m: mins % 60,
      defaultValue: `${hours}h ${mins % 60}m`,
    });
  }
  const days = Math.floor(hours / 24);
  return i18n.t('common:duration.daysHours', {
    d: days,
    h: hours % 24,
    defaultValue: `${days}d ${hours % 24}h`,
  });
}
