/** One metric of a framework in the assignment history, as the card lists it. */
export type HistoryMetricLine = {
  id: string;
  name: string;
  /** The score as shown ("4.26", or "Not scored yet"). */
  score: string;
  /** The score as a number; null while the metric has not been scored. */
  value: number | null;
};

/** What the user has asked the history card to narrow down to. */
export type HistoryFilters = {
  /** Matches a framework name, the PI name, a metric name or a metric score. */
  search: string;
  /** Names of the metrics to keep; empty keeps every metric. */
  metrics: ReadonlySet<string>;
  /** Lowest score to keep; null for no lower bound. */
  min: number | null;
  /** Highest score to keep; null for no upper bound. */
  max: number | null;
};

export const NO_HISTORY_FILTERS: HistoryFilters = {
  search: '',
  metrics: new Set<string>(),
  min: null,
  max: null,
};

export const hasScoreRange = (filters: HistoryFilters): boolean =>
  filters.min !== null || filters.max !== null;

/** True when anything narrows the card down. */
export const isFilteringHistory = (filters: HistoryFilters): boolean =>
  filters.search.trim() !== '' || filters.metrics.size > 0 || hasScoreRange(filters);

const matchesTerm = (text: string, term: string): boolean => text.toLowerCase().includes(term);

const inScoreRange = (value: number | null, filters: HistoryFilters): boolean => {
  if (!hasScoreRange(filters)) return true;
  if (value === null) return false;
  return (
    (filters.min === null || value >= filters.min) && (filters.max === null || value <= filters.max)
  );
};

/**
 * Keeps the metrics of one framework that match every filter. A search term that matches one of the
 * framework's labels (its name, the PI name) keeps all of its metrics; otherwise a metric must
 * match the term by name or by score. The metric and score filters then narrow the rest down.
 */
export function filterHistoryMetrics<T extends HistoryMetricLine>(
  lines: readonly T[],
  frameworkLabels: readonly string[],
  filters: HistoryFilters,
): T[] {
  const term = filters.search.trim().toLowerCase();
  const labelMatches = term !== '' && frameworkLabels.some((label) => matchesTerm(label, term));
  return lines.filter(
    (line) =>
      (filters.metrics.size === 0 || filters.metrics.has(line.name)) &&
      inScoreRange(line.value, filters) &&
      (term === '' ||
        labelMatches ||
        matchesTerm(line.name, term) ||
        (line.value !== null && matchesTerm(line.score, term))),
  );
}
