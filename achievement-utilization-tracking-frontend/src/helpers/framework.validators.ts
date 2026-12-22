import { roundWeight } from '@helpers/math.utils';

/** Metrics every scoring framework must include. They are also protected on the Global Metrics
 *  page (can't be deactivated or deleted). */
export const MANDATORY_METRIC_NAMES: ReadonlySet<string> = new Set([
  'PI Objectives',
  'Stakeholders Satisfaction',
]);

/**
 * Compares metric names ignoring case, extra spaces and singular/plural, because the app spells
 * these metrics in more than one way ("Stakeholders Satisfaction" and "Stakeholder Satisfaction").
 */
const normalizeName = (name: string): string =>
  name
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/s$/, ''))
    .join(' ');

const MANDATORY_KEYS: ReadonlySet<string> = new Set([...MANDATORY_METRIC_NAMES].map(normalizeName));

/** True for PI Objectives and Stakeholders Satisfaction, however they are capitalised or pluralised. */
export const isMandatoryMetric = (name: string): boolean => MANDATORY_KEYS.has(normalizeName(name));

/** Metric names the backend's score calculation and ARM/Sonar syncs look up by name. */
export const KNOWN_METRIC_NAMES: readonly string[] = [
  'PI Objectives',
  'Stakeholders Satisfaction',
  'Operation Stability',
  'SonarQube Report',
  'Security Rating',
];

const editDistance = (a: string, b: string): number => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
};

/**
 * Returns the known metric name this one looks like a misspelling of (for example
 * "Operational Stability" for "Operation Stability"), or null when it matches a known name
 * or resembles none. A misspelt name can leave the backend unable to attach synced scores.
 */
export function suggestKnownMetricName(name: string): string | null {
  const key = normalizeName(name);
  if (!key) return null;
  const known = KNOWN_METRIC_NAMES.map((n) => ({ name: n, key: normalizeName(n) }));
  if (known.some((k) => k.key === key)) return null;
  const close = known.find((k) => editDistance(k.key, key) <= 3);
  return close ? close.name : null;
}

/**
 * A scoring framework is valid — and so can be activated — when it has metrics, includes both
 * mandatory metrics (PI Objectives and Stakeholders Satisfaction), and its metric weights add up to
 * exactly 1 (the same rule the framework editor enforces on save).
 * Returns the reason it can't be activated, or null when it is valid.
 */
export function validateFrameworkForActivation(
  metrics: readonly { name: string; weight: number }[],
): string | null {
  if (metrics.length === 0) {
    return 'This framework has no metrics, so it cannot be activated.';
  }

  const present = new Set(metrics.map((m) => normalizeName(m.name)));
  const missing = [...MANDATORY_METRIC_NAMES].filter((name) => !present.has(normalizeName(name)));
  if (missing.length > 0) {
    return `A framework must include the mandatory metrics to be activated — missing: ${missing.join(', ')}.`;
  }

  const total = roundWeight(metrics.reduce((sum, m) => sum + m.weight, 0));
  if (total !== 1) {
    return `Weights must sum to 1.00 to activate this framework — current total is ${total}.`;
  }
  return null;
}
