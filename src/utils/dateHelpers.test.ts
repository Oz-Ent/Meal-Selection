import {
  extractDateParts,
  formatDate,
  formatDateRange,
  formatDayDate,
  formatWeekDateRange,
  getActiveDayIndex,
  getActiveMenuDayIndex,
  getDateForDayOfWeek,
  getDateFromISOWeek,
  getISOWeekAndYear,
  getMenuDayPastStatus,
  getSchedulingWeekAndYear,
  isMenuDayPast,
  isMenuDayToday,
  parseDateSafe,
  resolveStartingDayIndex,
} from './dateHelpers';

describe('dateHelpers', () => {
  describe('extractDateParts', () => {
    it('extracts month, date, and year from an ISO date string', () => {
      const result = extractDateParts('2026-11-04');
      expect(result).toEqual({
        month: 'NOV',
        date: 4,
        year: 2026,
        dayName: 'Wednesday',
      });
    });

    it('extracts month, date, and year from a Date object', () => {
      const d = new Date(Date.UTC(2026, 10, 4));
      const result = extractDateParts(d);
      expect(result.month).toBe('NOV');
      expect(result.date).toBe(4);
      expect(result.year).toBe(2026);
      expect(result.dayName).toBe('Wednesday');
    });

    it('extracts date from weekday name and week+year context', () => {
      // Week 45 of 2026: Wednesday is 2026-11-04
      const result = extractDateParts('Wednesday', { week: 45, year: 2026 });
      expect(result.month).toBe('NOV');
      expect(result.date).toBe(4);
      expect(result.year).toBe(2026);
    });

    it('extracts date from an object with day, week, and year', () => {
      const result = extractDateParts({ day: 'WEDNESDAY', week: 45, year: 2026 });
      expect(result.month).toBe('NOV');
      expect(result.date).toBe(4);
      expect(result.year).toBe(2026);
    });

    it('extracts date from an object with createdAt ISO string', () => {
      const result = extractDateParts({ createdAt: '2026-11-04T12:00:00Z' });
      expect(result.month).toBe('NOV');
      expect(result.date).toBe(4);
      expect(result.year).toBe(2026);
    });

    it('handles "Today" using refDate', () => {
      const fakeToday = new Date(Date.UTC(2026, 10, 4));
      const result = extractDateParts('Today', { refDate: fakeToday });
      expect(result.month).toBe('NOV');
      expect(result.date).toBe(4);
      expect(result.year).toBe(2026);
    });

    it('falls back to refDate for null, undefined, or empty string', () => {
      const fakeToday = new Date(Date.UTC(2026, 10, 4));
      expect(extractDateParts(null, { refDate: fakeToday }).date).toBe(4);
      expect(extractDateParts(undefined, { refDate: fakeToday }).date).toBe(4);
      expect(extractDateParts('   ', { refDate: fakeToday }).date).toBe(4);
    });
  });

  describe('parseDateSafe', () => {
    it('returns null for null, undefined, or empty values', () => {
      expect(parseDateSafe(null)).toBeNull();
      expect(parseDateSafe(undefined)).toBeNull();
      expect(parseDateSafe('')).toBeNull();
    });

    it('returns valid Date unchanged and null for invalid Date', () => {
      const d = new Date(Date.UTC(2026, 10, 4));
      expect(parseDateSafe(d)).toBe(d);
      expect(parseDateSafe(new Date('invalid-date'))).toBeNull();
    });

    it('parses YYYY-MM-DD explicitly in UTC', () => {
      const parsed = parseDateSafe('2026-11-04');
      expect(parsed).not.toBeNull();
      expect(parsed?.getUTCFullYear()).toBe(2026);
      expect(parsed?.getUTCMonth()).toBe(10);
      expect(parsed?.getUTCDate()).toBe(4);
    });

    it('parses ISO date-time strings', () => {
      const parsed = parseDateSafe('2026-11-04T15:30:00.000Z');
      expect(parsed).not.toBeNull();
      expect(parsed?.getUTCDate()).toBe(4);
    });

    it('returns null for unparseable strings', () => {
      expect(parseDateSafe('not-a-date')).toBeNull();
    });
  });

  describe('formatDate', () => {
    it('returns empty string for null or invalid date', () => {
      expect(formatDate(null)).toBe('');
      expect(formatDate('invalid')).toBe('');
    });

    it('formats a date as Sep 1, 2026 by default', () => {
      expect(formatDate('2026-11-04')).toBe('Nov 4, 2026');
    });

    it('applies custom Intl options', () => {
      expect(formatDate('2026-11-04', { month: 'long', year: undefined })).toBe('November 4');
    });
  });

  describe('formatDateRange', () => {
    it('handles empty inputs', () => {
      expect(formatDateRange(null, null)).toBe('');
      expect(formatDateRange('2026-11-04', null)).toBe('Nov 4, 2026');
      expect(formatDateRange(null, '2026-11-04')).toBe('Nov 4, 2026');
    });

    it('formats same day correctly', () => {
      expect(formatDateRange('2026-11-04', '2026-11-04')).toBe('Nov 4, 2026');
    });

    it('formats range within the same month', () => {
      expect(formatDateRange('2026-11-02', '2026-11-06')).toBe('Nov 2 - 6, 2026');
    });

    it('formats range across different months in the same year', () => {
      expect(formatDateRange('2026-10-28', '2026-11-03')).toBe('Oct 28 - Nov 3, 2026');
    });

    it('formats range across different years', () => {
      expect(formatDateRange('2025-12-29', '2026-01-02')).toBe('Dec 29, 2025 - Jan 2, 2026');
    });
  });

  describe('getISOWeekAndYear & getSchedulingWeekAndYear', () => {
    // Wednesday Nov 4, 2026 is in ISO Week 45
    it('keeps midweek date in the current week for both ISO and scheduling', () => {
      const wednesday = new Date(Date.UTC(2026, 10, 4)); // Wednesday
      expect(getISOWeekAndYear(wednesday)).toEqual({ week: 45, year: 2026 });
      expect(getSchedulingWeekAndYear(wednesday)).toEqual({
        week: 45,
        year: 2026,
        isNextWeek: false,
      });
    });

    it('rolls over on Friday for scheduling but not ISO', () => {
      const friday = new Date(Date.UTC(2026, 10, 6)); // Friday
      // ISO week remains 45
      expect(getISOWeekAndYear(friday)).toEqual({ week: 45, year: 2026 });
      // Scheduling rolls over to next week (Week 46)
      expect(getSchedulingWeekAndYear(friday)).toEqual({
        week: 46,
        year: 2026,
        isNextWeek: true,
      });
    });

    it('rolls over on Saturday & Sunday for both ISO and scheduling', () => {
      const saturday = new Date(Date.UTC(2026, 10, 7)); // Saturday
      const sunday = new Date(Date.UTC(2026, 10, 8)); // Sunday

      expect(getISOWeekAndYear(saturday)).toEqual({ week: 46, year: 2026 });
      expect(getISOWeekAndYear(sunday)).toEqual({ week: 46, year: 2026 });

      expect(getSchedulingWeekAndYear(saturday)).toEqual({
        week: 46,
        year: 2026,
        isNextWeek: true,
      });
      expect(getSchedulingWeekAndYear(sunday)).toEqual({
        week: 46,
        year: 2026,
        isNextWeek: true,
      });
    });
  });

  describe('getDateFromISOWeek & formatWeekDateRange', () => {
    it('returns Monday Date of ISO week', () => {
      const monday = getDateFromISOWeek(45, 2026);
      expect(monday.getUTCFullYear()).toBe(2026);
      expect(monday.getUTCMonth()).toBe(10); // November (0-based)
      expect(monday.getUTCDate()).toBe(2); // Monday Nov 2, 2026
    });

    it('formats Mon to Fri date range for the week', () => {
      expect(formatWeekDateRange(45, 2026)).toBe('Nov 2 - 6, 2026');
    });
  });

  describe('getDateForDayOfWeek & formatDayDate', () => {
    it('returns corresponding date for weekday name or index', () => {
      const wednesdayByName = getDateForDayOfWeek(45, 2026, 'WEDNESDAY');
      const wednesdayByIndex = getDateForDayOfWeek(45, 2026, 2);
      expect(wednesdayByName.getUTCDate()).toBe(4);
      expect(wednesdayByIndex.getUTCDate()).toBe(4);
    });

    it('formats single day date without year', () => {
      expect(formatDayDate(45, 2026, 'WEDNESDAY')).toBe('Nov 4');
    });
  });

  describe('getActiveDayIndex', () => {
    it('returns 0 for Monday through 4 for Friday', () => {
      const monday = new Date(2026, 10, 2); // Monday
      const friday = new Date(2026, 10, 6); // Friday
      expect(getActiveDayIndex(monday)).toBe(0);
      expect(getActiveDayIndex(friday)).toBe(4);
    });

    it('returns -1 for Saturday and Sunday', () => {
      const saturday = new Date(2026, 10, 7);
      const sunday = new Date(2026, 10, 8);
      expect(getActiveDayIndex(saturday)).toBe(-1);
      expect(getActiveDayIndex(sunday)).toBe(-1);
    });
  });

  describe('getMenuDayPastStatus & isMenuDayPast & isMenuDayToday', () => {
    const week = 45;
    const year = 2026;

    it('detects today before cutoff (not past, active)', () => {
      const refDate = new Date(2026, 10, 4, 9, 0, 0); // Wednesday Nov 4, 9:00 AM
      const status = getMenuDayPastStatus(week, year, 'WEDNESDAY', refDate, 10);
      expect(status.isToday).toBe(true);
      expect(status.isClosedToday).toBe(false);
      expect(status.isPast).toBe(false);
      expect(isMenuDayToday(week, year, 'WEDNESDAY', refDate)).toBe(true);
      expect(isMenuDayPast(week, year, 'WEDNESDAY', refDate, 10)).toBe(false);
    });

    it('detects today at or after cutoff (past/closed)', () => {
      const refDate = new Date(2026, 10, 4, 10, 30, 0); // Wednesday Nov 4, 10:30 AM
      const status = getMenuDayPastStatus(week, year, 'WEDNESDAY', refDate, 10);
      expect(status.isToday).toBe(true);
      expect(status.isClosedToday).toBe(true);
      expect(status.isPast).toBe(true);
      expect(isMenuDayPast(week, year, 'WEDNESDAY', refDate, 10)).toBe(true);
    });

    it('detects past calendar days as past', () => {
      const refDate = new Date(2026, 10, 4, 9, 0, 0); // Wednesday Nov 4
      const status = getMenuDayPastStatus(week, year, 'MONDAY', refDate);
      expect(status.isPast).toBe(true);
      expect(status.isToday).toBe(false);
      expect(isMenuDayPast(week, year, 'MONDAY', refDate)).toBe(true);
    });

    it('detects upcoming days as upcoming and not past', () => {
      const refDate = new Date(2026, 10, 4, 9, 0, 0); // Wednesday Nov 4
      const status = getMenuDayPastStatus(week, year, 'FRIDAY', refDate);
      expect(status.isUpcoming).toBe(true);
      expect(status.isPast).toBe(false);
      expect(isMenuDayPast(week, year, 'FRIDAY', refDate)).toBe(false);
    });
  });

  describe('getActiveMenuDayIndex', () => {
    it('returns index of menu day matching today', () => {
      const refDate = new Date(2026, 10, 4); // Wednesday
      const menuDays = [{ day: 'MONDAY' }, { day: 'TUESDAY' }, { day: 'WEDNESDAY' }];
      expect(getActiveMenuDayIndex(45, 2026, menuDays, refDate)).toBe(2);
    });

    it('returns -1 when today is not in menuDays or list is empty', () => {
      const refDate = new Date(2026, 10, 4);
      expect(getActiveMenuDayIndex(45, 2026, [], refDate)).toBe(-1);
      expect(getActiveMenuDayIndex(45, 2026, [{ day: 'MONDAY' }], refDate)).toBe(-1);
    });
  });

  describe('getDefaultStartingDay & resolveMenuDayArrayIndex', () => {
    it('returns 1-based weekday (Monday=1 ... Friday=5) and Monday(1) on weekends', () => {
      const { getDefaultStartingDay } = jest.requireActual('./dateHelpers');
      expect(getDefaultStartingDay(new Date('2026-11-30T12:00:00'))).toBe(1); // Monday
      expect(getDefaultStartingDay(new Date('2026-12-01T12:00:00'))).toBe(2); // Tuesday
      expect(getDefaultStartingDay(new Date('2026-12-03T12:00:00'))).toBe(4); // Thursday
      expect(getDefaultStartingDay(new Date('2026-12-04T12:00:00'))).toBe(5); // Friday
      expect(getDefaultStartingDay(new Date('2026-12-05T12:00:00'))).toBe(1); // Saturday -> Monday
      expect(getDefaultStartingDay(new Date('2026-12-06T12:00:00'))).toBe(1); // Sunday -> Monday
    });

    it('resolves 1-based startingIndex to matching 0-based menuDays index', () => {
      const { resolveMenuDayArrayIndex } = jest.requireActual('./dateHelpers');
      const menuDays = [
        { day: 'MONDAY' },
        { day: 'TUESDAY' },
        { day: 'WEDNESDAY' },
        { day: 'THURSDAY' },
        { day: 'FRIDAY' },
      ];
      expect(resolveMenuDayArrayIndex(1, menuDays)).toBe(0);
      expect(resolveMenuDayArrayIndex(2, menuDays)).toBe(1);
      expect(resolveMenuDayArrayIndex(4, menuDays)).toBe(3);
      expect(resolveMenuDayArrayIndex(5, menuDays)).toBe(4);
    });
  });

  describe('resolveStartingDayIndex', () => {
    it('returns startingIndex if valid and within bounds', () => {
      expect(resolveStartingDayIndex(2, 5, 1)).toBe(2);
      expect(resolveStartingDayIndex(0, 5, 3)).toBe(0);
    });

    it('falls back to fallbackActiveIndex if startingIndex is invalid or out of bounds', () => {
      expect(resolveStartingDayIndex(undefined, 5, 3)).toBe(3);
      expect(resolveStartingDayIndex(-1, 5, 2)).toBe(2);
      expect(resolveStartingDayIndex(7, 5, 4)).toBe(4);
    });

    it('falls back to 0 if both startingIndex and fallbackActiveIndex are invalid', () => {
      expect(resolveStartingDayIndex(undefined, 5, -1)).toBe(0);
      expect(resolveStartingDayIndex(undefined, 5, undefined)).toBe(0);
    });
  });
});
