import { describe, it, expect } from 'vitest';
import {
  formatStartDate,
  formatMonthYear,
  shortMonth,
  formatDateLong,
  formatDateShort,
  formatDateTime,
  isJavaDateArray,
  formatJavaDateArray,
  toLocalIsoDate,
  fromLocalIsoDate,
} from '@helpers/date.utils';

describe('date.utils', () => {
  describe('toLocalIsoDate', () => {
    it('keeps the calendar date a local-midnight Date shows, whatever the timezone', () => {
      expect(toLocalIsoDate(new Date(2026, 8, 1))).toBe('2026-09-01');
      expect(toLocalIsoDate(new Date(2026, 10, 30))).toBe('2026-11-30');
    });

    it('zero-pads the month and day', () => {
      expect(toLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    });
  });

  describe('formatStartDate', () => {
    it('formats an ISO date to long form', () => {
      expect(formatStartDate('2025-01-15')).toBe('15 January 2025');
    });

    it('formats the first day of the year', () => {
      expect(formatStartDate('2024-01-01')).toBe('1 January 2024');
    });

    it('formats December correctly', () => {
      expect(formatStartDate('2024-12-31')).toBe('31 December 2024');
    });

    it('formats mid-year dates', () => {
      expect(formatStartDate('2025-06-15')).toBe('15 June 2025');
    });

    it('handles datetime strings by ignoring the time component', () => {
      expect(formatStartDate('2025-03-20T08:30:00')).toBe('20 March 2025');
    });

    it('formats February correctly', () => {
      expect(formatStartDate('2024-02-29')).toBe('29 February 2024');
    });
  });

  describe('formatMonthYear', () => {
    it('formats an ISO date to "Month Year"', () => {
      expect(formatMonthYear('2025-01-15')).toBe('January 2025');
    });

    it('ignores the day component', () => {
      expect(formatMonthYear('2025-01-01')).toBe('January 2025');
      expect(formatMonthYear('2025-01-31')).toBe('January 2025');
    });

    it('formats December correctly', () => {
      expect(formatMonthYear('2024-12-25')).toBe('December 2024');
    });

    it('handles datetime strings by ignoring the time component', () => {
      expect(formatMonthYear('2025-03-20T08:30:00')).toBe('March 2025');
    });
  });

  describe('shortMonth', () => {
    it('returns abbreviated January', () => {
      expect(shortMonth('2025-01-01')).toBe('Jan');
    });

    it('returns abbreviated March', () => {
      expect(shortMonth('2025-03-01')).toBe('Mar');
    });

    it('returns abbreviated December', () => {
      expect(shortMonth('2025-12-25')).toBe('Dec');
    });

    it('returns abbreviated September', () => {
      expect(shortMonth('2025-09-10')).toBe('Sept');
    });

    it('returns abbreviated June', () => {
      expect(shortMonth('2025-06-01')).toBe('Jun');
    });

    it('handles datetime strings by ignoring the time component', () => {
      expect(shortMonth('2025-04-15T00:00:00')).toBe('Apr');
    });

    it('returns abbreviated August', () => {
      expect(shortMonth('2025-08-20')).toBe('Aug');
    });
  });

  describe('formatDateLong', () => {
    it('formats a date in long form', () => {
      expect(formatDateLong('2025-01-15')).toBe('15 January 2025');
    });

    it('formats December 31st correctly', () => {
      expect(formatDateLong('2024-12-31')).toBe('31 December 2024');
    });

    it('formats the first day of a month', () => {
      expect(formatDateLong('2025-06-01')).toBe('1 June 2025');
    });

    it('formats February on a leap year', () => {
      expect(formatDateLong('2024-02-29')).toBe('29 February 2024');
    });

    it('formats March correctly', () => {
      expect(formatDateLong('2025-03-10')).toBe('10 March 2025');
    });

    it('formats November correctly', () => {
      expect(formatDateLong('2025-11-05')).toBe('5 November 2025');
    });
  });

  describe('formatDateTime', () => {
    // No zone in the input, so it is read and shown in the same (local) zone on any machine.
    it('shows the date and the time to the minute', () => {
      expect(formatDateTime('2026-11-26T10:14:35')).toBe('26 Nov 2026, 10:14');
    });

    it('pads the hour and the minute', () => {
      expect(formatDateTime('2026-01-05T07:03:00')).toBe('5 Jan 2026, 07:03');
    });
  });

  describe('formatDateShort', () => {
    it('formats a date with abbreviated month', () => {
      expect(formatDateShort('2025-01-15')).toBe('15 Jan 2025');
    });

    it('formats December with abbreviated month', () => {
      expect(formatDateShort('2024-12-31')).toBe('31 Dec 2024');
    });

    it('formats September with abbreviated month', () => {
      expect(formatDateShort('2025-09-10')).toBe('10 Sept 2025');
    });

    it('formats June with abbreviated month', () => {
      expect(formatDateShort('2025-06-01')).toBe('1 Jun 2025');
    });

    it('formats March with abbreviated month', () => {
      expect(formatDateShort('2025-03-20')).toBe('20 Mar 2025');
    });

    it('formats August with abbreviated month', () => {
      expect(formatDateShort('2025-08-07')).toBe('7 Aug 2025');
    });
  });

  describe('isJavaDateArray', () => {
    it('returns true for a valid [year, month, day] array', () => {
      expect(isJavaDateArray([2025, 6, 15])).toBe(true);
    });

    it('returns true for the minimum valid year (1000)', () => {
      expect(isJavaDateArray([1000, 1, 1])).toBe(true);
    });

    it('returns true for max valid month (12) and day (31)', () => {
      expect(isJavaDateArray([2024, 12, 31])).toBe(true);
    });

    it('returns true for arrays with extra elements beyond index 2', () => {
      expect(isJavaDateArray([2025, 6, 15, 10, 30, 0])).toBe(true);
    });

    it('returns false for an array with fewer than 3 elements', () => {
      expect(isJavaDateArray([2025, 6])).toBe(false);
    });

    it('returns false for an empty array', () => {
      expect(isJavaDateArray([])).toBe(false);
    });

    it('returns false when year is below 1000', () => {
      expect(isJavaDateArray([999, 1, 1])).toBe(false);
    });

    it('returns false when month is 0', () => {
      expect(isJavaDateArray([2025, 0, 1])).toBe(false);
    });

    it('returns false when month is 13', () => {
      expect(isJavaDateArray([2025, 13, 1])).toBe(false);
    });

    it('returns false when day is 0', () => {
      expect(isJavaDateArray([2025, 6, 0])).toBe(false);
    });

    it('returns false when day is 32', () => {
      expect(isJavaDateArray([2025, 6, 32])).toBe(false);
    });

    it('returns false when any element is not a number', () => {
      expect(isJavaDateArray([2025, '6', 15] as unknown[])).toBe(false);
    });

    it('returns false for a single-element array', () => {
      expect(isJavaDateArray([2025])).toBe(false);
    });
  });

  describe('formatJavaDateArray', () => {
    it('formats the 1st with "st" suffix', () => {
      expect(formatJavaDateArray([2025, 6, 1])).toBe('1st June 2025');
    });

    it('formats the 2nd with "nd" suffix', () => {
      expect(formatJavaDateArray([2025, 6, 2])).toBe('2nd June 2025');
    });

    it('formats the 3rd with "rd" suffix', () => {
      expect(formatJavaDateArray([2025, 6, 3])).toBe('3rd June 2025');
    });

    it('formats the 4th with "th" suffix', () => {
      expect(formatJavaDateArray([2025, 6, 4])).toBe('4th June 2025');
    });

    it('formats the 11th with "th" (special case)', () => {
      expect(formatJavaDateArray([2025, 6, 11])).toBe('11th June 2025');
    });

    it('formats the 12th with "th" (special case)', () => {
      expect(formatJavaDateArray([2025, 6, 12])).toBe('12th June 2025');
    });

    it('formats the 13th with "th" (special case)', () => {
      expect(formatJavaDateArray([2025, 6, 13])).toBe('13th June 2025');
    });

    it('formats the 20th with "th"', () => {
      expect(formatJavaDateArray([2025, 6, 20])).toBe('20th June 2025');
    });

    it('formats the 21st with "st"', () => {
      expect(formatJavaDateArray([2025, 6, 21])).toBe('21st June 2025');
    });

    it('formats the 22nd with "nd"', () => {
      expect(formatJavaDateArray([2025, 6, 22])).toBe('22nd June 2025');
    });

    it('formats the 23rd with "rd"', () => {
      expect(formatJavaDateArray([2025, 6, 23])).toBe('23rd June 2025');
    });

    it('formats the 31st with "st"', () => {
      expect(formatJavaDateArray([2025, 1, 31])).toBe('31st January 2025');
    });

    it('uses the correct month name for December', () => {
      expect(formatJavaDateArray([2024, 12, 25])).toBe('25th December 2024');
    });

    it('formats a February date correctly', () => {
      expect(formatJavaDateArray([2024, 2, 14])).toBe('14th February 2024');
    });
  });

  describe('fromLocalIsoDate', () => {
    it('reads a YYYY-MM-DD string as that local calendar day', () => {
      const date = fromLocalIsoDate('2026-06-30');
      expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 5, 30]);
    });

    it('round-trips with toLocalIsoDate', () => {
      expect(toLocalIsoDate(fromLocalIsoDate('2026-01-01'))).toBe('2026-01-01');
    });
  });
});
