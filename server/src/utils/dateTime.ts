const IST_OFFSET_MINUTES = 330; // Asia/Kolkata is fixed UTC+05:30 with no DST
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface IstDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the exact number of calendar days in a 1-indexed month (1 = Jan, 2 = Feb, ... 12 = Dec).
 */
export function getDaysInCalendarMonth(year: number, month1to12: number): number {
  const monthIndex = ((month1to12 - 1) % 12 + 12) % 12;
  switch (monthIndex) {
    case 1:
      return isLeapYear(year) ? 29 : 28;
    case 3:
    case 5:
    case 8:
    case 10:
      return 30;
    default:
      return 31;
  }
}

export function getIstDateParts(date: Date): IstDateParts {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    millisecond: shifted.getUTCMilliseconds(),
  };
}

export function fromIstDateParts(parts: IstDateParts): Date {
  const utcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    parts.millisecond
  );
  return new Date(utcMs - IST_OFFSET_MS);
}

/**
 * Adds exact calendar months in Asia/Kolkata (or UTC if specified), clamping month-end dates.
 * Examples:
 * - 15 Dec + 2 months => 15 Feb (exclusive of end timestamp)
 * - 31 Dec 2023 + 2 months => 29 Feb 2024 (leap year)
 * - 31 Dec 2024 + 2 months => 28 Feb 2025 (non-leap year)
 */
export function addCalendarMonths(
  startDate: Date,
  months: number,
  timeZone = 'Asia/Kolkata'
): Date {
  if (!Number.isInteger(months)) {
    throw new Error('Calendar month duration must be an integer.');
  }

  if (timeZone !== 'Asia/Kolkata') {
    const startYear = startDate.getUTCFullYear();
    const startMonth0 = startDate.getUTCMonth();
    const totalMonths = startYear * 12 + startMonth0 + months;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth0 = ((totalMonths % 12) + 12) % 12;
    const maxDay = getDaysInCalendarMonth(targetYear, targetMonth0 + 1);
    const clampedDay = Math.min(startDate.getUTCDate(), maxDay);

    return new Date(
      Date.UTC(
        targetYear,
        targetMonth0,
        clampedDay,
        startDate.getUTCHours(),
        startDate.getUTCMinutes(),
        startDate.getUTCSeconds(),
        startDate.getUTCMilliseconds()
      )
    );
  }

  const parts = getIstDateParts(startDate);
  const totalMonths = parts.year * 12 + (parts.month - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1;
  const maxDay = getDaysInCalendarMonth(targetYear, targetMonth);
  const clampedDay = Math.min(parts.day, maxDay);

  return fromIstDateParts({
    ...parts,
    year: targetYear,
    month: targetMonth,
    day: clampedDay,
  });
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

export function getWholeDaysRemaining(targetDate: Date, now: Date): number {
  const diffMs = targetDate.getTime() - now.getTime();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / MS_PER_DAY);
}

/**
 * Returns YYYY-MM-DD in Asia/Kolkata for the given instant.
 */
export function getIstBusinessDateString(date: Date = new Date()): string {
  const parts = getIstDateParts(date);
  const mm = String(parts.month).padStart(2, '0');
  const dd = String(parts.day).padStart(2, '0');
  return `${parts.year}-${mm}-${dd}`;
}

export function isValidBusinessDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yStr, mStr, dStr] = value.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (month < 1 || month > 12) return false;
  const maxDay = getDaysInCalendarMonth(year, month);
  return day >= 1 && day <= maxDay;
}

const WEEKDAY_NAMES_FROM_UTC_DAY = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
] as const;

export type BusinessWeekday = (typeof WEEKDAY_NAMES_FROM_UTC_DAY)[number];

export function parseBusinessDate(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  if (!isValidBusinessDateString(dateStr)) {
    throw new Error(`Invalid business date: ${dateStr}`);
  }
  const [yStr, mStr, dStr] = dateStr.split('-');
  return {
    year: Number(yStr),
    month: Number(mStr),
    day: Number(dStr),
  };
}

export function formatBusinessDate(
  year: number,
  month1to12: number,
  day: number
): string {
  return `${String(year).padStart(4, '0')}-${String(month1to12).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function businessDateToEpochDay(dateStr: string): number {
  const { year, month, day } = parseBusinessDate(dateStr);
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function epochDayToBusinessDate(epochDay: number): string {
  const dt = new Date(epochDay * MS_PER_DAY);
  return formatBusinessDate(
    dt.getUTCFullYear(),
    dt.getUTCMonth() + 1,
    dt.getUTCDate()
  );
}

export function addDaysToBusinessDate(
  dateStr: string,
  deltaDays: number
): string {
  if (!Number.isInteger(deltaDays)) {
    throw new Error('Day offset must be an integer.');
  }
  return epochDayToBusinessDate(businessDateToEpochDay(dateStr) + deltaDays);
}

export function diffBusinessDays(dateA: string, dateB: string): number {
  return businessDateToEpochDay(dateA) - businessDateToEpochDay(dateB);
}

export function getWeekdayForBusinessDate(dateStr: string): BusinessWeekday {
  const { year, month, day } = parseBusinessDate(dateStr);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return WEEKDAY_NAMES_FROM_UTC_DAY[utcDay];
}

export function isValidMonthString(value: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(value)) return false;
  const [, mStr] = value.split('-');
  const month = Number(mStr);
  return month >= 1 && month <= 12;
}

export function getMonthCalendarRange(monthStr: string): {
  month: string;
  year: number;
  monthNumber: number;
  daysInMonth: number;
  startDate: string;
  endDate: string;
  endDateExclusive: string;
  dates: string[];
} {
  if (!isValidMonthString(monthStr)) {
    throw new Error(`Invalid calendar month: ${monthStr}`);
  }
  const [yStr, mStr] = monthStr.split('-');
  const year = Number(yStr);
  const monthNumber = Number(mStr);
  const daysInMonth = getDaysInCalendarMonth(year, monthNumber);
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    dates.push(formatBusinessDate(year, monthNumber, day));
  }
  const startDate = dates[0];
  const endDate = dates[dates.length - 1];
  const endDateExclusive = addDaysToBusinessDate(endDate, 1);

  return {
    month: monthStr,
    year,
    monthNumber,
    daysInMonth,
    startDate,
    endDate,
    endDateExclusive,
    dates,
  };
}


