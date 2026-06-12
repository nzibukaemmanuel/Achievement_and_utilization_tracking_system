import { MONTH_FILTER_OPTIONS } from './bonus-calculator.data';
import { MONTH_NAMES } from './date.data';

describe('bonus-calculator.data', () => {
  describe('MONTH_FILTER_OPTIONS', () => {
    it('has 13 entries (All Months + 12 months)', () => {
      expect(MONTH_FILTER_OPTIONS).toHaveLength(13);
    });

    it('first option is the "All Months" catch-all', () => {
      expect(MONTH_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All Months' });
    });

    it('month values are 1-based string numbers', () => {
      for (let i = 1; i <= 12; i++) {
        expect(MONTH_FILTER_OPTIONS[i].value).toBe(String(i));
      }
    });

    it('month labels match MONTH_NAMES', () => {
      for (let i = 0; i < 12; i++) {
        expect(MONTH_FILTER_OPTIONS[i + 1].label).toBe(MONTH_NAMES[i]);
      }
    });
  });
});
