import { describe, it, expect } from 'vitest';
import { predictPiCode } from '@helpers/pi.utils';

describe('pi.utils', () => {
  describe('predictPiCode', () => {
    it('predicts the first code for a year with no existing periods', () => {
      expect(predictPiCode(new Date('2026-02-01'), [])).toBe('PI-26.1');
    });

    it('increments sequentially based on existing codes for the same year', () => {
      const existing = [{ code: 'PI-25.1' }, { code: 'PI-25.2' }];
      expect(predictPiCode(new Date('2025-07-01'), existing)).toBe('PI-25.3');
    });

    it('ignores codes from other years when predicting a new year code', () => {
      const existing = [{ code: 'PI-25.1' }, { code: 'PI-25.2' }];
      expect(predictPiCode(new Date('2026-02-01'), existing)).toBe('PI-26.1');
    });

    it('fills the smallest available number instead of colliding after a gap', () => {
      // PI-26.1 already exists (e.g. created for a Dec-starting period), so the
      // next PI created in 2026 must skip it rather than re-predict 'PI-26.1'
      const existing = [{ code: 'PI-26.1' }];
      expect(predictPiCode(new Date('2026-02-01'), existing)).toBe('PI-26.2');
    });

    it('never predicts a code that already exists, even with a gap in the sequence', () => {
      const existing = [{ code: 'PI-25.1' }, { code: 'PI-25.3' }];
      expect(predictPiCode(new Date('2025-07-01'), existing)).toBe('PI-25.2');
    });
  });
});
