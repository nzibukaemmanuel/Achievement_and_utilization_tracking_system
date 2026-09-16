import { validateMetricName, validateFrameworkName } from './string.validators';

describe('validateMetricName', () => {
  // ── required validation ───────────────────────────────────────────────────

  it('returns error when value is empty', () => {
    expect(validateMetricName('')).toBe('Metric name is required.');
  });

  it('returns error when value is only whitespace', () => {
    expect(validateMetricName('   ')).toBe('Metric name is required.');
  });

  it('returns error when value is a single tab character', () => {
    expect(validateMetricName('\t')).toBe('Metric name is required.');
  });

  // ── character validation ──────────────────────────────────────────────────

  it('returns error when value contains numbers', () => {
    expect(validateMetricName('Metric1')).toBe('Only letters are allowed — no numbers or symbols.');
  });

  it('returns error when value contains symbols', () => {
    expect(validateMetricName('Metric!')).toBe('Only letters are allowed — no numbers or symbols.');
  });

  it('returns error when value contains a hyphen', () => {
    expect(validateMetricName('PI-Objectives')).toBe(
      'Only letters are allowed — no numbers or symbols.',
    );
  });

  it('returns error when value contains an underscore', () => {
    expect(validateMetricName('pi_score')).toBe(
      'Only letters are allowed — no numbers or symbols.',
    );
  });

  it('returns error when value contains a dot', () => {
    expect(validateMetricName('Score.Value')).toBe(
      'Only letters are allowed — no numbers or symbols.',
    );
  });

  it('returns error when value contains only a number', () => {
    expect(validateMetricName('123')).toBe('Only letters are allowed — no numbers or symbols.');
  });

  // ── valid inputs ──────────────────────────────────────────────────────────

  it('returns null for a valid single word', () => {
    expect(validateMetricName('Metric')).toBeNull();
  });

  it('returns null for a valid multi-word name', () => {
    expect(validateMetricName('PI Objectives')).toBeNull();
  });

  it('returns null for an all-uppercase name', () => {
    expect(validateMetricName('DELIVERY')).toBeNull();
  });

  it('returns null for a single letter name', () => {
    expect(validateMetricName('A')).toBeNull();
  });

  it('returns null for a lowercase name', () => {
    expect(validateMetricName('quality')).toBeNull();
  });

  it('trims before validating', () => {
    expect(validateMetricName('  Metric  ')).toBeNull();
  });

  it('returns null for a name with multiple spaces between words', () => {
    expect(validateMetricName('PI  Objectives')).toBeNull();
  });
});

describe('validateFrameworkName', () => {
  // ── required validation ───────────────────────────────────────────────────

  it('returns error when value is empty', () => {
    expect(validateFrameworkName('')).toBe('Framework name is required.');
  });

  it('returns error when value is only whitespace', () => {
    expect(validateFrameworkName('   ')).toBe('Framework name is required.');
  });

  // ── must start with letter ────────────────────────────────────────────────

  it('returns error when name starts with a digit', () => {
    expect(validateFrameworkName('1Framework')).toBe('Framework name must start with a letter.');
  });

  it('returns error when name is only numbers', () => {
    expect(validateFrameworkName('123')).toBe('Framework name must start with a letter.');
  });

  it('returns error when name starts with a space then digit (after trim)', () => {
    expect(validateFrameworkName('  2024')).toBe('Framework name must start with a letter.');
  });

  // ── character validation ──────────────────────────────────────────────────

  it('returns error when name contains symbols', () => {
    expect(validateFrameworkName('Frame@work')).toBe(
      'Only letters, numbers, and spaces are allowed.',
    );
  });

  it('returns error when name contains a hyphen', () => {
    expect(validateFrameworkName('Standard-Plus')).toBe(
      'Only letters, numbers, and spaces are allowed.',
    );
  });

  it('returns error when name contains an underscore', () => {
    expect(validateFrameworkName('standard_plus')).toBe(
      'Only letters, numbers, and spaces are allowed.',
    );
  });

  it('returns error when name contains a dot', () => {
    expect(validateFrameworkName('v1.0')).toBe('Only letters, numbers, and spaces are allowed.');
  });

  // ── valid inputs ──────────────────────────────────────────────────────────

  it('returns null for a valid alphabetic name', () => {
    expect(validateFrameworkName('Standard')).toBeNull();
  });

  it('returns null for a name with letters and numbers', () => {
    expect(validateFrameworkName('Framework2024')).toBeNull();
  });

  it('returns null for a multi-word name', () => {
    expect(validateFrameworkName('Platform Delivery')).toBeNull();
  });

  it('returns null for an all-uppercase name', () => {
    expect(validateFrameworkName('STANDARD')).toBeNull();
  });

  it('returns null for a single letter', () => {
    expect(validateFrameworkName('A')).toBeNull();
  });

  it('trims before validating', () => {
    expect(validateFrameworkName('  Valid  ')).toBeNull();
  });

  it('returns null for a name that starts with a letter and ends with a number', () => {
    expect(validateFrameworkName('Q3')).toBeNull();
  });
});
