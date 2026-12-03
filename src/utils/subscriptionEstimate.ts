import type {
  ProductRecord,
  SubscriptionFrequency,
  SubscriptionPricingMode,
  WeekdayName,
} from '../types/api';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const WEEKDAY_NAMES: WeekdayName[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export function isLeapYearClient(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonthClient(year: number, month1to12: number): number {
  const m = ((month1to12 - 1) % 12 + 12) % 12;
  if (m === 1) return isLeapYearClient(year) ? 29 : 28;
  if (m === 3 || m === 5 || m === 8 || m === 10) return 30;
  return 31;
}

function businessDateToEpochDay(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (m < 1 || m > 12 || d < 1 || d > getDaysInMonthClient(y, m)) return null;
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function calculateHalfUpLinePaiseClient(
  quantityBase: number,
  pricePaise: number,
  pricingQuantityBase: number
): number {
  if (quantityBase <= 0 || pricePaise <= 0 || pricingQuantityBase <= 0) {
    return 0;
  }
  const num = BigInt(quantityBase) * BigInt(pricePaise);
  const den = BigInt(pricingQuantityBase);
  return Number((num * 2n + den) / (2n * den));
}

export function formatBaseQuantityForInput(
  quantityBase: number,
  displayUnit: ProductRecord['displayUnit']
): string {
  if (displayUnit === 'LITRE' || displayUnit === 'KG') {
    const val = quantityBase / 1000;
    return Number.isInteger(val)
      ? String(val)
      : val.toFixed(3).replace(/\.?0+$/, '');
  }
  return String(quantityBase);
}

export function formatPaiseForInput(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees)
    ? String(rupees)
    : rupees.toFixed(2).replace(/\.?0+$/, '');
}

export interface LiveSubscriptionEstimate {
  month: string;
  daysInMonth: number;
  scheduledDays: number;
  totalExpectedQuantityBase: number;
  effectivePricePaise: number | null;
  estimatedMonthlyChargesPaise: number | null;
  hasMissingRate: boolean;
}

export function computeLiveSubscriptionEstimate(params: {
  month: string;
  product: ProductRecord | null;
  quantityBase: number | null;
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDays: number | null;
  startDate: string;
  endDateExclusive?: string | null;
  recurrenceAnchorDate?: string;
  pricingMode: SubscriptionPricingMode;
  fixedPricePaise: number | null;
}): LiveSubscriptionEstimate | null {
  if (!params.product || !params.quantityBase || params.quantityBase <= 0) {
    return null;
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(params.month)) return null;
  const startEpoch = businessDateToEpochDay(params.startDate);
  if (startEpoch === null) return null;

  const endEpoch =
    params.endDateExclusive && params.endDateExclusive.trim()
      ? businessDateToEpochDay(params.endDateExclusive.trim())
      : null;

  const anchorEpoch =
    businessDateToEpochDay(
      params.recurrenceAnchorDate?.trim() || params.startDate
    ) ?? startEpoch;

  const [yStr, mStr] = params.month.split('-');
  const year = Number(yStr);
  const monthNum = Number(mStr);
  const daysInMonth = getDaysInMonthClient(year, monthNum);

  let scheduledDays = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${yStr}-${mStr}-${String(day).padStart(2, '0')}`;
    const dayEpoch = businessDateToEpochDay(dateStr);
    if (dayEpoch === null) continue;
    if (dayEpoch < startEpoch) continue;
    if (endEpoch !== null && dayEpoch >= endEpoch) continue;

    const utcDay = new Date(Date.UTC(year, monthNum - 1, day)).getUTCDay();
    const weekday = WEEKDAY_NAMES[utcDay];

    let matches = false;
    switch (params.frequency) {
      case 'DAILY':
        matches = true;
        break;
      case 'ALTERNATE_DAYS': {
        const delta = dayEpoch - anchorEpoch;
        matches = delta >= 0 && delta % 2 === 0;
        break;
      }
      case 'EVERY_N_DAYS': {
        const n = params.intervalDays ?? 0;
        const delta = dayEpoch - anchorEpoch;
        matches = n >= 2 && delta >= 0 && delta % n === 0;
        break;
      }
      case 'WEEKDAYS':
        matches = weekday !== 'SATURDAY' && weekday !== 'SUNDAY';
        break;
      case 'WEEKENDS':
        matches = weekday === 'SATURDAY' || weekday === 'SUNDAY';
        break;
      case 'SELECTED_WEEKDAYS':
        matches = params.selectedWeekdays.includes(weekday);
        break;
    }

    if (matches) {
      scheduledDays += 1;
    }
  }

  const effectivePricePaise =
    params.pricingMode === 'CUSTOMER_FIXED_RATE'
      ? params.fixedPricePaise
      : params.product.currentRate?.pricePaise ?? null;

  const perDeliveryAmount =
    effectivePricePaise !== null
      ? calculateHalfUpLinePaiseClient(
          params.quantityBase,
          effectivePricePaise,
          params.product.pricingQuantityBase
        )
      : null;

  return {
    month: params.month,
    daysInMonth,
    scheduledDays,
    totalExpectedQuantityBase: scheduledDays * params.quantityBase,
    effectivePricePaise,
    estimatedMonthlyChargesPaise:
      perDeliveryAmount !== null ? perDeliveryAmount * scheduledDays : null,
    hasMissingRate: effectivePricePaise === null,
  };
}
