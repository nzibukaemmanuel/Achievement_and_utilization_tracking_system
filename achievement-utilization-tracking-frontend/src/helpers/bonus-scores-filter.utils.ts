import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import { COUNTRY_FROM_BACKEND } from '@core/data/resource.data';

export type BonusScoresFilters = {
  project: string;
  country: string;
  search: string;
};

/**
 * Narrows earned bonuses to the ones the Bonus Scores page shows for its filters. The page and its
 * export share this, so a file always holds the rows the filters leave on screen.
 */
export function filterEarnedBonuses(
  bonuses: readonly EarnedBonusItem[],
  filters: BonusScoresFilters,
  projectMap: ReadonlyMap<string, string>,
): EarnedBonusItem[] {
  const q = filters.search.toLowerCase().trim();
  let result = [...bonuses];
  if (filters.project) {
    result = result.filter((b) => (projectMap.get(b.employee.id) ?? '') === filters.project);
  }
  if (filters.country) {
    result = result.filter(
      (b) => (COUNTRY_FROM_BACKEND[b.employee.country] ?? '') === filters.country,
    );
  }
  if (q) {
    result = result.filter(
      (b) =>
        b.employee.fullName.toLowerCase().includes(q) ||
        (projectMap.get(b.employee.id) ?? '').toLowerCase().includes(q),
    );
  }
  return result;
}
