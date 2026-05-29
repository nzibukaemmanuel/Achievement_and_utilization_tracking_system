import type { FilterOption } from '@shared/types/filter-option';

export const POSITION_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All positions' },
  { value: 'Expert', label: 'Expert' },
  { value: 'Senior Associate', label: 'Senior Associate' },
  { value: 'Principal', label: 'Principal' },
  { value: 'Junior Associate', label: 'Junior Associate' },
];
