import {
  filterHistoryMetrics,
  hasScoreRange,
  isFilteringHistory,
  NO_HISTORY_FILTERS,
  type HistoryFilters,
  type HistoryMetricLine,
} from './framework-history-filter.utils';

const LINES: HistoryMetricLine[] = [
  { id: 'm1', name: 'Quality', score: '85', value: 85 },
  { id: 'm2', name: 'Delivery', score: '92.5', value: 92.5 },
  { id: 'm3', name: 'Security', score: 'Not scored yet', value: null },
];
const LABELS = ['2025-2026 Standard', 'PI-28.4'];

const filters = (overrides: Partial<HistoryFilters> = {}): HistoryFilters => ({
  ...NO_HISTORY_FILTERS,
  ...overrides,
});
const namesOf = (lines: HistoryMetricLine[]) => lines.map((line) => line.name);
const run = (overrides: Partial<HistoryFilters> = {}) =>
  namesOf(filterHistoryMetrics(LINES, LABELS, filters(overrides)));

describe('isFilteringHistory', () => {
  it('is false with no filters and for a blank search', () => {
    expect(isFilteringHistory(NO_HISTORY_FILTERS)).toBe(false);
    expect(isFilteringHistory(filters({ search: '   ' }))).toBe(false);
  });

  it('is true for a search, a metric or a score bound', () => {
    expect(isFilteringHistory(filters({ search: 'a' }))).toBe(true);
    expect(isFilteringHistory(filters({ metrics: new Set(['Quality']) }))).toBe(true);
    expect(isFilteringHistory(filters({ min: 0 }))).toBe(true);
    expect(isFilteringHistory(filters({ max: 0 }))).toBe(true);
  });
});

describe('hasScoreRange', () => {
  it('is true when either bound is set, even at 0', () => {
    expect(hasScoreRange(NO_HISTORY_FILTERS)).toBe(false);
    expect(hasScoreRange(filters({ min: 0 }))).toBe(true);
    expect(hasScoreRange(filters({ max: 50 }))).toBe(true);
  });
});

describe('filterHistoryMetrics', () => {
  it('keeps every metric when nothing is filtered', () => {
    expect(filterHistoryMetrics(LINES, LABELS, NO_HISTORY_FILTERS)).toEqual(LINES);
  });

  describe('search', () => {
    it('matches a metric name, ignoring case', () => {
      expect(run({ search: 'deliv' })).toEqual(['Delivery']);
    });

    it('matches a metric score', () => {
      expect(run({ search: '92' })).toEqual(['Delivery']);
    });

    it('does not match the text shown for an unscored metric', () => {
      expect(run({ search: 'scored' })).toEqual([]);
    });

    it('keeps all metrics when the framework name matches', () => {
      expect(run({ search: 'standard' })).toEqual(['Quality', 'Delivery', 'Security']);
    });

    it('keeps all metrics when the PI name matches', () => {
      expect(run({ search: 'pi-28' })).toEqual(['Quality', 'Delivery', 'Security']);
    });

    it('returns nothing when nothing matches', () => {
      expect(run({ search: 'zzz' })).toEqual([]);
    });
  });

  describe('metric filter', () => {
    it('keeps the selected metric', () => {
      expect(run({ metrics: new Set(['Quality']) })).toEqual(['Quality']);
    });

    it('keeps every selected metric when several are chosen', () => {
      expect(run({ metrics: new Set(['Quality', 'Security']) })).toEqual(['Quality', 'Security']);
    });
  });

  describe('score range', () => {
    it('keeps scores at or above the minimum', () => {
      expect(run({ min: 90 })).toEqual(['Delivery']);
    });

    it('keeps scores at or below the maximum', () => {
      expect(run({ max: 85 })).toEqual(['Quality']);
    });

    it('includes both bounds', () => {
      expect(run({ min: 85, max: 92.5 })).toEqual(['Quality', 'Delivery']);
    });

    it('drops metrics that have not been scored once a bound is set', () => {
      expect(run({ min: 0 })).not.toContain('Security');
    });

    it('treats a bound of 0 as a bound', () => {
      expect(run({ max: 0 })).toEqual([]);
    });
  });

  it('applies the search, the metrics and the range together', () => {
    expect(run({ search: '9', metrics: new Set(['Quality', 'Delivery']), min: 90 })).toEqual([
      'Delivery',
    ]);
  });
});
