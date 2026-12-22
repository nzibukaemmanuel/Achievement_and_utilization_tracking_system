import type { BonusPeriodListItem } from '@core/types/bonus-period.types';

/** The statuses of a bonus period whose scores are final. */
const FINAL_STATUSES = new Set<BonusPeriodListItem['status']>(['FINALIZED', 'CLOSED']);

/**
 * The bonus period to open by default: the latest finalized (or closed) one by end date, or null
 * when none is final yet. A period still being computed or reviewed is not a default, as its
 * scores can still change.
 */
export function lastFinalizedBonusPeriod<T extends Pick<BonusPeriodListItem, 'status' | 'endDate'>>(
  periods: readonly T[],
): T | null {
  let latest: T | null = null;
  for (const period of periods) {
    if (!FINAL_STATUSES.has(period.status)) continue;
    if (latest === null || period.endDate > latest.endDate) latest = period;
  }
  return latest;
}
