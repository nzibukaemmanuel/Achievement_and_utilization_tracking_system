import type { FilterOption } from '@shared/types/filter-option';

export const RESOURCE_STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'On Leave', label: 'On Leave' },
  { value: 'Inactive', label: 'Inactive' },
];

export const RESOURCE_ROLE_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Roles' },
  { value: 'Software Engineer', label: 'Software Engineer' },
  { value: 'Senior Software Engineer', label: 'Senior Software Engineer' },
  { value: 'Tech Lead', label: 'Tech Lead' },
  { value: 'Product Manager', label: 'Product Manager' },
  { value: 'UX Designer', label: 'UX Designer' },
  { value: 'QA Engineer', label: 'QA Engineer' },
  { value: 'DevOps Engineer', label: 'DevOps Engineer' },
  { value: 'Data Analyst', label: 'Data Analyst' },
];
