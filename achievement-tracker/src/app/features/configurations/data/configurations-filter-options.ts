import { FilterOption } from '@shared/types/filter-option';

export const CONFIGURATIONS_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'Filter by Date' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];
