import type { TFunction } from 'i18next';
import type {
  CustomerCalendarDisplayStatus,
  CustomerPortalCalendarLine,
} from '../../types/api';
import { formatPaiseToInr, formatQuantityWithUnit } from '../../utils/formatters';

export interface StatusStyleMeta {
  dotClass: string;
  cellClass: string;
  labelClass: string;
  labelKey: string;
  defaultLabel: string;
}

export const CALENDAR_STATUS_STYLES: Record<
  CustomerCalendarDisplayStatus,
  StatusStyleMeta
> = {
  DELIVERED: {
    dotClass: 'bg-emerald-600',
    cellClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    labelClass: 'text-emerald-800 bg-emerald-100/80',
    labelKey: 'auth:customerPortal.statuses.DELIVERED',
    defaultLabel: 'Delivered',
  },
  COLLECTED: {
    dotClass: 'bg-teal-600',
    cellClass: 'bg-teal-50 border-teal-200 text-teal-950',
    labelClass: 'text-teal-800 bg-teal-100/80',
    labelKey: 'auth:customerPortal.statuses.COLLECTED',
    defaultLabel: 'Collected',
  },
  PARTIALLY_FULFILLED: {
    dotClass: 'bg-amber-500',
    cellClass: 'bg-amber-50 border-amber-300 text-amber-950',
    labelClass: 'text-amber-800 bg-amber-100/80',
    labelKey: 'auth:customerPortal.statuses.PARTIALLY_FULFILLED',
    defaultLabel: 'Partial',
  },
  PENDING: {
    dotClass: 'bg-sky-500',
    cellClass: 'bg-sky-50 border-sky-200 text-sky-950',
    labelClass: 'text-sky-800 bg-sky-100/80',
    labelKey: 'auth:customerPortal.statuses.PENDING',
    defaultLabel: 'Pending',
  },
  SCHEDULED: {
    dotClass: 'bg-teal-400',
    cellClass: 'bg-white border-dashed border-teal-300 text-slate-900',
    labelClass: 'text-teal-700 bg-teal-50',
    labelKey: 'auth:customerPortal.statuses.SCHEDULED',
    defaultLabel: 'Scheduled',
  },
  PLANNED_EXTRA: {
    dotClass: 'bg-indigo-500',
    cellClass: 'bg-indigo-50/70 border-dashed border-indigo-300 text-indigo-950',
    labelClass: 'text-indigo-800 bg-indigo-100/80',
    labelKey: 'auth:customerPortal.statuses.PLANNED_EXTRA',
    defaultLabel: 'Extra Planned',
  },
  SKIPPED: {
    dotClass: 'bg-orange-400',
    cellClass: 'bg-orange-50/70 border-orange-200 text-orange-900',
    labelClass: 'text-orange-800 bg-orange-100/70',
    labelKey: 'auth:customerPortal.statuses.SKIPPED',
    defaultLabel: 'Skipped',
  },
  CANCELLED: {
    dotClass: 'bg-rose-500',
    cellClass: 'bg-rose-50/70 border-rose-200 text-rose-900',
    labelClass: 'text-rose-800 bg-rose-100/70',
    labelKey: 'auth:customerPortal.statuses.CANCELLED',
    defaultLabel: 'Cancelled',
  },
  VACATION: {
    dotClass: 'bg-purple-400',
    cellClass: 'bg-purple-50/70 border-purple-200 text-purple-900',
    labelClass: 'text-purple-800 bg-purple-100/70',
    labelKey: 'auth:customerPortal.statuses.VACATION',
    defaultLabel: 'Vacation',
  },
  HOLIDAY: {
    dotClass: 'bg-slate-500',
    cellClass: 'bg-slate-100 border-slate-300 text-slate-800',
    labelClass: 'text-slate-700 bg-slate-200/80',
    labelKey: 'auth:customerPortal.statuses.HOLIDAY',
    defaultLabel: 'Shop Holiday',
  },
  UNSCHEDULED: {
    dotClass: 'bg-slate-300',
    cellClass: 'bg-slate-50/40 border-slate-100 text-slate-400',
    labelClass: 'text-slate-600 bg-slate-100',
    labelKey: 'auth:customerPortal.statuses.UNSCHEDULED',
    defaultLabel: 'No Milk',
  },
};

export function formatCalendarStatusLabel(
  t: TFunction,
  status: CustomerCalendarDisplayStatus
): string {
  const meta = CALENDAR_STATUS_STYLES[status];
  return t(meta.labelKey, { defaultValue: meta.defaultLabel });
}

export function formatBusinessDateShort(
  dateStr: string,
  locale?: string
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const intlLocale =
    !locale || locale === 'en-IN' ? 'en-IN' : `${locale}-u-nu-latn`;
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatMonthHeading(monthStr: string, locale?: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) return monthStr;
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  const intlLocale =
    !locale || locale === 'en-IN' ? 'en-IN' : `${locale}-u-nu-latn`;
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export function shiftMonthString(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  const nextY = Math.floor(total / 12);
  const nextM = ((total % 12) + 12) % 12;
  return `${String(nextY).padStart(4, '0')}-${String(nextM + 1).padStart(2, '0')}`;
}

export function formatLineQuantityPair(line: CustomerPortalCalendarLine): {
  scheduledLabel: string;
  actualLabel: string;
  extraLabel: string | null;
} {
  const scheduledLabel = formatQuantityWithUnit(
    line.scheduledQuantityBase,
    line.baseUnit,
    line.displayUnit
  );
  const actualLabel = formatQuantityWithUnit(
    line.actualQuantityBase,
    line.baseUnit,
    line.displayUnit
  );
  const extraLabel =
    line.extraQuantityBase > 0
      ? formatQuantityWithUnit(
          line.extraQuantityBase,
          line.baseUnit,
          line.displayUnit
        )
      : null;
  return { scheduledLabel, actualLabel, extraLabel };
}

export function formatEffectiveRate(
  pricePaise: number | null,
  pricingQuantityBase: number | null,
  baseUnit: 'ML' | 'GRAM' | 'PIECE' | 'PACKET',
  displayUnit: 'ML' | 'LITRE' | 'GRAM' | 'KG' | 'PIECE' | 'PACKET'
): string | null {
  if (pricePaise === null || !pricingQuantityBase || pricingQuantityBase <= 0) {
    return null;
  }
  const unitLabel = formatQuantityWithUnit(
    pricingQuantityBase,
    baseUnit,
    displayUnit
  );
  return `${formatPaiseToInr(pricePaise)} / ${unitLabel}`;
}
