import { validateMetricName, validateFrameworkName } from './string.validators';

describe('validateMetricName', () => {
  it('returns error when value is empty', () => {
    expect(validateMetricName('')).toBe('Metric name is required.');
  });

  it('returns error when value is only whitespace', () => {
    expect(validateMetricName('   ')).toBe('Metric name is required.');
  });

  it('returns error when value contains numbers', () => {
    expect(validateMetricName('Metric1')).toBe('Only letters are allowed — no numbers or symbols.');
  });

  it('returns error when value contains symbols', () => {
    expect(validateMetricName('Metric!')).toBe('Only letters are allowed — no numbers or symbols.');
  });

  it('returns null for a valid single word', () => {
    expect(validateMetricName('Metric')).toBeNull();
  });

  it('returns null for a valid multi-word name', () => {
    expect(validateMetricName('PI Objectives')).toBeNull();
  });

  it('trims before validating', () => {
    expect(validateMetricName('  Metric  ')).toBeNull();
  });
});

describe('validateFrameworkName', () => {
  it('returns error when value is empty', () => {
    expect(validateFrameworkName('')).toBe('Framework name is required.');
  });

  it('returns error when value is only whitespace', () => {
    expect(validateFrameworkName('   ')).toBe('Framework name is required.');
  });

  it('returns error when name starts with a digit', () => {
    expect(validateFrameworkName('1Framework')).toBe('Framework name must start with a letter.');
  });

  it('returns error when name contains symbols', () => {
    expect(validateFrameworkName('Frame@work')).toBe(
      'Only letters, numbers, and spaces are allowed.',
    );
  });

  it('returns null for a valid alphabetic name', () => {
    expect(validateFrameworkName('Standard')).toBeNull();
  });

  it('returns null for a name with letters and numbers', () => {
    expect(validateFrameworkName('Framework2024')).toBeNull();
  });

  it('returns null for a multi-word name', () => {
    expect(validateFrameworkName('Platform Delivery')).toBeNull();
  });

  it('trims before validating', () => {
    expect(validateFrameworkName('  Valid  ')).toBeNull();
  });
});
