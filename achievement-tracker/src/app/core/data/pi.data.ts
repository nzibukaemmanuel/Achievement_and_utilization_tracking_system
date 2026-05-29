import { FilterOption } from '@shared/types/filter-option';

export const PI_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Active',
  UPCOMING: 'Upcoming',
  COMPLETED: 'Completed',
  FINALIZED: 'Finalized',
};

export const STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FINALIZED', label: 'Finalized' },
];
