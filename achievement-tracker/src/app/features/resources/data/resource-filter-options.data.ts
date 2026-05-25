import type { FilterOption } from '@shared/types/filter-option';
import type { BonusEligibility } from '@resources/types/project.types';
import type { ResourcePageTab } from '@resources/types/resource.types';

export const RESOURCE_PAGE_TABS: { id: ResourcePageTab; label: string }[] = [
  { id: 'projects', label: 'Projects' },
  { id: 'clock-it', label: 'Clock-IT Data' },
  { id: 'employees', label: 'Employees' },
];

export const PROJECT_TYPE_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Types' },
  { value: 'Client', label: 'Client' },
  { value: 'Internal', label: 'Internal' },
];

export const BONUS_ELIGIBILITY_OPTIONS: BonusEligibility[] = [
  'Client',
  'Internal Approved',
  'Internal Unapproved',
];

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

// Maps backend BonusEligibility enum values to frontend display strings
export const BONUS_ELIGIBILITY_FROM_BACKEND: Record<string, BonusEligibility> = {
  CLIENT: 'Client',
  INTERNAL_APPROVED: 'Internal Approved',
  CLIENT_NON_BILLABLE: 'Internal Unapproved',
};

// Maps frontend display strings to backend BonusEligibility enum values
export const BONUS_ELIGIBILITY_TO_BACKEND: Record<BonusEligibility, string> = {
  Client: 'CLIENT',
  'Internal Approved': 'INTERNAL_APPROVED',
  'Internal Unapproved': 'CLIENT_NON_BILLABLE',
};
