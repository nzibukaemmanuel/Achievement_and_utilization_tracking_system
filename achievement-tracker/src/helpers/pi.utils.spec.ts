import { describe, it, expect } from 'vitest';
import { predictPiCode } from '@helpers/pi.utils';

describe('pi.utils', () => {
  describe('predictPiCode', () => {
    it('predicts the first code for a year with no existing periods', () => {
      expect(predictPiCode(new Date('2026-02-01'), [])).toBe('PI-26.1');
    });

    it('counts only periods whose startDate falls in the same calendar year', () => {
      const existing = [
        { code: 'PI-25.1', startDate: '2025-01-01' },
        { code: 'PI-25.2', startDate: '2025-04-01' },
        { code: 'PI-26.1', startDate: '2025-12-01' },
      ];
      expect(predictPiCode(new Date('2025-07-01'), existing)).toBe('PI-25.4');
    });

    it('ignores periods from other years when predicting a new year code', () => {
      const existing = [
        { code: 'PI-25.1', startDate: '2025-01-01' },
        { code: 'PI-26.1', startDate: '2025-12-01' },
      ];
      expect(predictPiCode(new Date('2026-02-01'), existing)).toBe('PI-26.1');
    });
  });
});
