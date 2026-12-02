import { DAY_NAME_TO_ENUM, DAY_NAME_TO_INDEX, DayOfWeek, days } from './Enums/DayOfWeek';

export interface CalendarBadgeDateParts {
  month: string; // e.g. "NOV"
  date: number;  // e.g. 4
  year: number;  // e.g. 2026
  dayName?: string; // e.g. "Wednesday"
}

const WEEKEND_OFFSET_MAP: Record<string, number> = {
  SATURDAY: 5,
  SUNDAY: 6,
};

/**
 * Extracts structured calendar date parts ({ month: 'NOV', date: 4, year: 2026, dayName: 'Wednesday' })
 * from a selection, date string, weekday name, or Date object.
 */
export function extractDateParts(
  input?: string | Date | { week?: number; year?: number; day?: string; dayName?: string; createdAt?: string } | null,
  context?: { week?: number; year?: number; refDate?: Date },
): CalendarBadgeDateParts {
  const ref = context?.refDate ?? new Date();

  const resolveDate = (): Date => {
    if (!input) return ref;
    if (input instanceof Date) return isNaN(input.getTime()) ? ref : input;

    if (typeof input === 'object') {
      if (input.createdAt) {
        const parsed = parseDateSafe(input.createdAt);
        if (parsed) return parsed;
      }
      const targetDay = input.day || input.dayName;
      const targetWeek = input.week ?? context?.week;
      const targetYear = input.year ?? context?.year;
      if (targetDay && targetWeek && targetYear) {
        return getDateForDayOfWeek(targetWeek, targetYear, targetDay);
      }
      return ref;
    }

    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed || trimmed.toLowerCase() === 'today') return ref;

      const upperDay = trimmed.toUpperCase();
      if (DAY_NAME_TO_INDEX[upperDay] !== undefined || upperDay === 'SATURDAY' || upperDay === 'SUNDAY') {
        const { week, year } = context?.week && context?.year
          ? { week: context.week, year: context.year }
          : getISOWeekAndYear(ref);
        return getDateForDayOfWeek(week, year, upperDay);
      }

      return parseDateSafe(trimmed) ?? ref;
    }

    return ref;
  };

  const d = resolveDate();
  return {
    month: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase(),
    date: d.getUTCDate(),
    year: d.getUTCFullYear(),
    dayName: d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
  };
}

/**
 * Safely parses a Date object or ISO / date string into a Date object normalized to UTC.
 * Prevents local timezone shifts (e.g. YYYY-MM-DD turning into previous day in negative UTC offsets).
 */
export function parseDateSafe(dateInput: string | Date | null | undefined): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    }
    const d = new Date(dateInput);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/**
 * Formats a single date into a human-readable string (e.g. "Sep 1, 2026").
 */
export function formatDate(
  dateInput: string | Date | null | undefined,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = parseDateSafe(dateInput);
  if (!d) return '';

  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  });
}

/**
 * Formats a start and end date range concisely:
 * - Same month: "Sep 1 - 30, 2026"
 * - Different month, same year: "Aug 15 - Sep 15, 2026"
 * - Different year: "Dec 20, 2025 - Jan 10, 2026"
 */
export function formatDateRange(
  startDateInput: string | Date | null | undefined,
  endDateInput: string | Date | null | undefined,
): string {
  const start = parseDateSafe(startDateInput);
  const end = parseDateSafe(endDateInput);

  if (!start && !end) return '';
  if (start && !end) return formatDate(start);
  if (!start && end) return formatDate(end);
  if (!start || !end) return '';

  const startMonth = start.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const endMonth = end.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  const startDay = start.getUTCDate();
  const endDay = end.getUTCDate();

  if (startYear !== endYear) {
    return `${startMonth} ${startDay}, ${startYear} - ${endMonth} ${endDay}, ${endYear}`;
  }
  if (startMonth === endMonth) {
    return startDay === endDay
      ? `${startMonth} ${startDay}, ${startYear}`
      : `${startMonth} ${startDay} - ${endDay}, ${startYear}`;
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${startYear}`;
}

/**
 * Shared week calculation engine for selection schedules.
 * Shifts weekend/Friday forward so meal choices target the active/coming cycle.
 */
function calculateWeekAndYear(
  date: Date,
  rollOnFriday: boolean,
): { week: number; year: number; isNextWeek: boolean } {
  const d = new Date(date.valueOf());
  d.setUTCHours(0, 0, 0, 0);

  const day = d.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const isNextWeek = (rollOnFriday && day === 5) || day === 6 || day === 0;
  if (rollOnFriday && day === 5) {
    d.setUTCDate(d.getUTCDate() + 3); // Friday -> next Monday
  } else if (day === 6) {
    d.setUTCDate(d.getUTCDate() + 2); // Saturday -> next Monday
  } else if (day === 0) {
    d.setUTCDate(d.getUTCDate() + 1); // Sunday -> next Monday
  }

  // ISO week anchor (Thursday)
  const isoDay = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - isoDay);

  const year = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.floor((Number(d) - Number(yearStart)) / 86400000 / 7) + 1;

  return { week, year, isNextWeek };
}

/**
 * Calculates current selection week and year. On weekends (Sat/Sun),
 * rolls over to the upcoming week.
 */
export function getISOWeekAndYear(date: Date = new Date()): { week: number; year: number } {
  const { week, year } = calculateWeekAndYear(date, false);
  return { week, year };
}

/**
 * The Mon–Fri work week is effectively over by Friday, so admin scheduling
 * actions taken Fri/Sat/Sun target the coming week rather than the current one.
 */
export function getSchedulingWeekAndYear(date: Date = new Date()): {
  week: number;
  year: number;
  isNextWeek: boolean;
} {
  return calculateWeekAndYear(date, true);
}

/**
 * Returns Monday Date of a given ISO week and year in UTC.
 */
export function getDateFromISOWeek(week: number, year: number): Date {
  const simple = new Date(Date.UTC(year, 0, 4));
  const day = simple.getUTCDay() || 7;
  simple.setUTCDate(simple.getUTCDate() - day + 1 + (week - 1) * 7);
  return simple;
}

/**
 * Formats Monday to Friday date range for a given week and year.
 */
export function formatWeekDateRange(week: number, year: number): string {
  const start = getDateFromISOWeek(week, year);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 4); // Mon to Fri
  return formatDateRange(start, end);
}

/**
 * Resolves Date for a given weekday name or 0-based offset within an ISO week.
 */
export function getDateForDayOfWeek(
  week: number,
  year: number,
  dayNameOrIndex: string | number,
): Date {
  const date = getDateFromISOWeek(week, year);
  const offset =
    typeof dayNameOrIndex === 'number'
      ? dayNameOrIndex
      : DAY_NAME_TO_INDEX[dayNameOrIndex.toUpperCase()] ??
        WEEKEND_OFFSET_MAP[dayNameOrIndex.toUpperCase()] ??
        0;
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

/**
 * Formats a specific weekday within a week as "Sep 1".
 */
export function formatDayDate(week: number, year: number, dayName: string): string {
  return formatDate(getDateForDayOfWeek(week, year, dayName), { year: undefined });
}

/**
 * Returns the 0-based active weekday index (0 = Monday ... 4 = Friday),
 * or -1 when the date is on a weekend (Saturday or Sunday).
 */
export function getActiveDayIndex(refDate: Date = new Date()): number {
  const jsDay = refDate.getDay();
  return jsDay >= DayOfWeek.Monday && jsDay <= DayOfWeek.Friday ? jsDay - 1 : -1;
}

/**
 * Global active weekday index (0 = Monday ... 4 = Friday, or -1 on weekends).
 */
export const globalActiveDayIndex: number = getActiveDayIndex();

/**
 * Comprehensive menu day timeline status (past, today, upcoming, closed cutoff).
 */
export function getMenuDayPastStatus(
  week: number,
  year: number,
  dayName: string,
  refDate: Date = new Date(),
  cutoffHour: number = 10,
): {
  isPast: boolean;
  isToday: boolean;
  isUpcoming: boolean;
  isClosedToday: boolean;
  activeDayIndex: number;
} {
  const dayDate = getDateForDayOfWeek(week, year, dayName);
  dayDate.setUTCHours(0, 0, 0, 0);

  const refDayDate = new Date(Date.UTC(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()));

  const dayTime = dayDate.getTime();
  const todayTime = refDayDate.getTime();
  const isPastCalendar = dayTime < todayTime;
  const isToday = dayTime === todayTime;
  const isClosedToday = isToday && refDate.getHours() >= cutoffHour;

  return {
    isPast: isPastCalendar || isClosedToday,
    isToday,
    isUpcoming: dayTime > todayTime && !isClosedToday,
    isClosedToday,
    activeDayIndex: isToday
      ? (DAY_NAME_TO_INDEX[dayName.toUpperCase()] ?? getActiveDayIndex(refDate))
      : getActiveDayIndex(refDate),
  };
}

/**
 * Checks if a specific week/year/dayName corresponds to today's date.
 */
export function isMenuDayToday(
  week: number,
  year: number,
  dayName: string,
  refDate: Date = new Date(),
): boolean {
  const dayDate = getDateForDayOfWeek(week, year, dayName);
  return (
    dayDate.getUTCFullYear() === refDate.getFullYear() &&
    dayDate.getUTCMonth() === refDate.getMonth() &&
    dayDate.getUTCDate() === refDate.getDate()
  );
}

/**
 * Finds the index of today's menu day within an array of menuDays, or -1 if not found.
 */
export function getActiveMenuDayIndex(
  week: number,
  year: number,
  menuDays: ReadonlyArray<{ day?: string }>,
  refDate: Date = new Date(),
): number {
  if (!menuDays.length) return -1;
  return menuDays.findIndex((d) => Boolean(d.day && isMenuDayToday(week, year, d.day, refDate)));
}

/**
 * Returns the 1-based weekday number (1 = Monday ... 5 = Friday) for a given date,
 * defaulting to Monday (1) when the date falls on a weekend.
 */
export function getDefaultStartingDay(refDate: Date = new Date()): number {
  const jsDay = refDate.getDay();
  return jsDay >= DayOfWeek.Monday && jsDay <= DayOfWeek.Friday ? jsDay : DayOfWeek.Monday;
}

/**
 * Resolves a 1-based starting day index (1 = Monday ... 5 = Friday) to a 0-based
 * index within `menuDays`, matching day names first and falling back to bounds clamping.
 */
export function resolveMenuDayArrayIndex(
  startingIndex: number,
  menuDays: ReadonlyArray<{ day?: string }>,
): number {
  if (!menuDays.length) {
    return Math.max(startingIndex - 1, 0);
  }
  const matchedByDay = menuDays.findIndex(
    (d) => d.day && DAY_NAME_TO_ENUM[d.day.toUpperCase()] === startingIndex,
  );
  if (matchedByDay >= 0) {
    return matchedByDay;
  }
  return Math.min(Math.max(startingIndex - 1, 0), menuDays.length - 1);
}

/**
 * Resolves a safe starting day index clamped within bounds with fallback support.
 */
export function resolveStartingDayIndex(
  startingIndex?: number,
  totalDays: number = days.length,
  fallbackActiveIndex: number = -1,
): number {
  const isValid = (idx?: number): idx is number =>
    idx !== undefined && Number.isInteger(idx) && idx >= 0 && (totalDays <= 0 || idx < totalDays);

  if (isValid(startingIndex)) return startingIndex;
  if (isValid(fallbackActiveIndex)) return fallbackActiveIndex;
  return 0;
}

/**
 * Checks if a specific menu day is in the past (or closed for today after cutoff hour).
 */
export function isMenuDayPast(
  week: number,
  year: number,
  dayName: string,
  refDate: Date = new Date(),
  cutoffHour: number = 10,
): boolean {
  return getMenuDayPastStatus(week, year, dayName, refDate, cutoffHour).isPast;
}
