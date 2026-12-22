import { normalizeObjectiveScore, parseObjectiveScore } from './objective-score.utils';

describe('normalizeObjectiveScore', () => {
  it('removes a trailing percent sign', () => {
    expect(normalizeObjectiveScore('100%')).toBe('100');
    expect(normalizeObjectiveScore('87.5%')).toBe('87.5');
  });

  it('trims spaces around the number and the sign', () => {
    expect(normalizeObjectiveScore(' 72 % ')).toBe('72');
  });

  it('leaves a plain number, empty text and text unchanged', () => {
    expect(normalizeObjectiveScore('85')).toBe('85');
    expect(normalizeObjectiveScore('')).toBe('');
    expect(normalizeObjectiveScore('abc')).toBe('abc');
  });

  it('returns an empty string for a missing value', () => {
    expect(normalizeObjectiveScore(undefined)).toBe('');
  });

  it('only removes one sign, so 10%% stays invalid', () => {
    expect(normalizeObjectiveScore('10%%')).toBe('10%');
  });
});

describe('parseObjectiveScore', () => {
  it('reads a plain number', () => {
    expect(parseObjectiveScore('85')).toBe(85);
  });

  it('reads a number with a percent sign', () => {
    expect(parseObjectiveScore('100%')).toBe(100);
    expect(parseObjectiveScore('0%')).toBe(0);
  });

  it('ignores spaces around the number and the sign', () => {
    expect(parseObjectiveScore(' 72 % ')).toBe(72);
  });

  it('reads a decimal', () => {
    expect(parseObjectiveScore('87.5%')).toBe(87.5);
  });

  it('keeps a negative number negative so it can be rejected', () => {
    expect(parseObjectiveScore('-5%')).toBe(-5);
  });

  it('returns NaN for an empty or missing value', () => {
    expect(parseObjectiveScore('')).toBeNaN();
    expect(parseObjectiveScore('%')).toBeNaN();
    expect(parseObjectiveScore(undefined)).toBeNaN();
  });

  it('returns NaN for text', () => {
    expect(parseObjectiveScore('abc')).toBeNaN();
    expect(parseObjectiveScore('10%%')).toBeNaN();
  });
});
