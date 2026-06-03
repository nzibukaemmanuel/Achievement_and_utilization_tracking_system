import { roundWeight } from './math.utils';

describe('roundWeight', () => {
  it('rounds to 2 decimal places', () => {
    // 0.415 * 100 = 41.5 exactly in IEEE 754, so Math.round gives 42 → 0.42
    expect(roundWeight(0.415)).toBe(0.42);
  });

  it('avoids IEEE 754 drift for 0.08 * 6', () => {
    expect(roundWeight(0.08 * 6)).toBe(0.48);
  });

  it('returns integers unchanged', () => {
    expect(roundWeight(1)).toBe(1);
    expect(roundWeight(0)).toBe(0);
  });

  it('rounds down when third decimal is below 5', () => {
    expect(roundWeight(0.124)).toBe(0.12);
  });

  it('rounds up when third decimal is 5 or above', () => {
    expect(roundWeight(0.125)).toBe(0.13);
  });

  it('handles values already at 2 decimal places', () => {
    expect(roundWeight(0.25)).toBe(0.25);
    expect(roundWeight(0.5)).toBe(0.5);
  });

  it('handles negative numbers', () => {
    expect(roundWeight(-0.126)).toBe(-0.13);
  });
});
