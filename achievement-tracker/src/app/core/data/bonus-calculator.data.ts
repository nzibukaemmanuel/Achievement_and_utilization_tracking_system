import { FilterOption } from '@core/types/filter-option.types';
import { MONTH_NAMES } from './date.data';

export const MONTH_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Months' },
  ...MONTH_NAMES.map((name, index) => ({ value: String(index + 1), label: name })),
];

export const SENIORITY_LABELS: Record<string, string> = {
  PR: 'Principal',
  SA: 'Senior Associate',
  JA: 'Junior Associate',
  EX: 'Expert',
  AS: 'Associate',
};
