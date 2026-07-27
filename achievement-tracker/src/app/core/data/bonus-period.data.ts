import { FilterOption } from '@core/types/filter-option.types';
import type { BonusPeriodDetailTab } from '@core/types/store.types';

export const BONUS_PERIOD_STATUS_LABELS: Record<string, string> = {
  UPCOMING: 'Upcoming',
  ACTIVE: 'Active',
  COMPUTING: 'Computing',
  FINANCE_REVIEW: 'Finance Review',
  FINALIZED: 'Finalized',
  CLOSED: 'Closed',
};

export const STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPUTING', label: 'Computing' },
  { value: 'FINANCE_REVIEW', label: 'Finance Review' },
  { value: 'FINALIZED', label: 'Finalized' },
  { value: 'CLOSED', label: 'Closed' },
];

export const BONUS_PERIOD_DETAIL_TABS: { value: BonusPeriodDetailTab; label: string }[] = [
  { value: 'client', label: 'Client Projects' },
  { value: 'internal', label: 'Internal Projects' },
  { value: 'cap-history', label: 'Cap Override History' },
  { value: 'finance-history', label: 'Finance Entry History' },
];
