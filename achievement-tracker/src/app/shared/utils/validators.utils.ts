const LETTERS_ONLY = /^[a-zA-Z\s]+$/;

/** Returns an error message if the metric name is invalid, or null if valid. */
export function validateMetricName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Metric name is required.';
  if (!LETTERS_ONLY.test(trimmed)) return 'Only letters are allowed — no numbers or symbols.';
  return null;
}

const LETTERS_NUMBERS = /^[a-zA-Z][a-zA-Z0-9\s]*$/;

/** Returns an error message if the framework name is invalid, or null if valid. */
export function validateFrameworkName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Framework name is required.';
  if (/^[0-9]/.test(trimmed)) return 'Framework name must start with a letter.';
  if (!LETTERS_NUMBERS.test(trimmed)) return 'Only letters, numbers, and spaces are allowed.';
  return null;
}
