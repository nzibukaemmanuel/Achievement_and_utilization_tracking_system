import { FilterOption } from '@core/types/filter-option.types';
import type { BonusPeriodDetailTab } from '@core/types/store.types';

export const BONUS_PERIOD_STATUS_LABELS: Record<string, string> = {
  UPCOMING: 'Upcoming',
  ACTIVE: 'Active',
  COMPUTING: 'Computing',
  FINALIZED: 'Finalized',
};

export const STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPUTING', label: 'Computing' },
  { value: 'FINALIZED', label: 'Finalized' },
];

export const BONUS_PERIOD_DETAIL_TABS: readonly { value: BonusPeriodDetailTab; label: string }[] = [
  { value: 'client', label: 'Client Projects' },
  { value: 'internal', label: 'Internal Projects' },
];
