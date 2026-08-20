import { formatPercent, roundWeight } from './math.utils';

describe('roundWeight', () => {
  it('rounds to 2 decimal places', () => {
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

  it('handles zero exactly', () => {
    expect(roundWeight(0)).toBe(0);
  });

  it('handles large integers', () => {
    expect(roundWeight(1000)).toBe(1000);
    expect(roundWeight(9999)).toBe(9999);
  });

  it('handles large decimals', () => {
    expect(roundWeight(999.999)).toBe(1000);
    expect(roundWeight(100.005)).toBe(100.01);
  });

  it('handles very small positive fractions', () => {
    expect(roundWeight(0.001)).toBe(0);
    expect(roundWeight(0.004)).toBe(0);
    expect(roundWeight(0.005)).toBe(0.01);
  });

  it('handles negative values already at 2 decimal places', () => {
    expect(roundWeight(-0.5)).toBe(-0.5);
    expect(roundWeight(-1.25)).toBe(-1.25);
  });

  it('handles 1 divided by 3 drift', () => {
    expect(roundWeight(1 / 3)).toBe(0.33);
  });

  it('handles 2 divided by 3 drift', () => {
    expect(roundWeight(2 / 3)).toBe(0.67);
  });

  it('returns -0 for -0 (IEEE 754 identity)', () => {
    expect(Object.is(roundWeight(-0), -0)).toBe(true);
  });
});

describe('formatPercent', () => {
  it('appends the % unit to a numeric score', () => {
    expect(formatPercent(85)).toBe('85%');
  });

  it('appends the % unit to zero', () => {
    expect(formatPercent(0)).toBe('0%');
  });

  it('returns a dash for null', () => {
    expect(formatPercent(null)).toBe('-');
  });

  it('returns a dash for undefined', () => {
    expect(formatPercent(undefined)).toBe('-');
  });
});
