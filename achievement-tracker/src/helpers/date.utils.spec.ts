import { describe, it, expect } from 'vitest';
import { formatStartDate, shortMonth } from '@helpers/date.utils';

describe('date.utils', () => {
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
  });
});
