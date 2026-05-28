import { validateMetricName, validateFrameworkName } from './string.validators';

describe('validateMetricName', () => {
  it('returns error when name is empty string', () => {
    expect(validateMetricName('')).toBe('Metric name is required.');
  });

  it('returns error when name is only whitespace', () => {
    expect(validateMetricName('   ')).toBe('Metric name is required.');
  });

  it('returns error when name contains numbers', () => {
    expect(validateMetricName('Quality123')).toBe(
      'Only letters are allowed — no numbers or symbols.',
    );
  });

  it('returns error when name contains symbols', () => {
    expect(validateMetricName('Quality!')).toBe(
      'Only letters are allowed — no numbers or symbols.',
    );
  });

  it('returns null for a valid single-word name', () => {
    expect(validateMetricName('Quality')).toBeNull();
  });

  it('returns null for a valid multi-word name with spaces', () => {
    expect(validateMetricName('Code Quality')).toBeNull();
  });

  it('trims whitespace before validating', () => {
    expect(validateMetricName('  Quality  ')).toBeNull();
  });
});

describe('validateFrameworkName', () => {
  it('returns error when name is empty', () => {
    expect(validateFrameworkName('')).toBe('Framework name is required.');
  });

  it('returns error when name is only whitespace', () => {
    expect(validateFrameworkName('   ')).toBe('Framework name is required.');
  });

  it('returns error when name starts with a number', () => {
    expect(validateFrameworkName('1Framework')).toBe('Framework name must start with a letter.');
  });

  it('returns error when name contains invalid symbols', () => {
    expect(validateFrameworkName('Framework!')).toBe(
      'Only letters, numbers, and spaces are allowed.',
    );
  });

  it('returns null for a valid letter-only name', () => {
    expect(validateFrameworkName('Standard')).toBeNull();
  });

  it('returns null for a name with letters and numbers', () => {
    expect(validateFrameworkName('Framework2025')).toBeNull();
  });

  it('returns null for a name with letters, numbers, and spaces', () => {
    expect(validateFrameworkName('Standard Framework 2025')).toBeNull();
  });

  it('trims whitespace before validating', () => {
    expect(validateFrameworkName('  Standard  ')).toBeNull();
  });
});
