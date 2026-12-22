import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import { lastFinalizedBonusPeriod } from './bonus-period.utils';

const period = (id: string, status: BonusPeriodListItem['status'], endDate: string) => ({
  id,
  status,
  endDate,
});

describe('lastFinalizedBonusPeriod', () => {
  it('picks the finalized period with the latest end date', () => {
    const result = lastFinalizedBonusPeriod([
      period('bp-1', 'FINALIZED', '2026-05-31'),
      period('bp-2', 'FINALIZED', '2026-11-30'),
      period('bp-3', 'FINALIZED', '2026-08-31'),
    ]);
    expect(result?.id).toBe('bp-2');
  });

  it('counts a closed period as final', () => {
    const result = lastFinalizedBonusPeriod([
      period('bp-1', 'FINALIZED', '2026-05-31'),
      period('bp-2', 'CLOSED', '2026-08-31'),
    ]);
    expect(result?.id).toBe('bp-2');
  });

  it('skips a later period that is still computing or in review', () => {
    const result = lastFinalizedBonusPeriod([
      period('bp-1', 'FINALIZED', '2026-08-31'),
      period('bp-2', 'COMPUTING', '2026-11-30'),
      period('bp-3', 'FINANCE_REVIEW', '2026-12-31'),
      period('bp-4', 'ACTIVE', '2027-02-28'),
      period('bp-5', 'UPCOMING', '2027-05-31'),
    ]);
    expect(result?.id).toBe('bp-1');
  });

  it('is null when no period is final', () => {
    expect(lastFinalizedBonusPeriod([period('bp-1', 'COMPUTING', '2026-11-30')])).toBeNull();
  });

  it('is null when there are no periods', () => {
    expect(lastFinalizedBonusPeriod([])).toBeNull();
  });
});
