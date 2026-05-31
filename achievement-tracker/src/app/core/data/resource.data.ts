import { BonusEligibility } from '@core/types/project.types';
import { ResourcePageTab } from '@core/types/resource.types';
import { FilterOption } from '@shared/types/filter-option';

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
  'Client Non-Billable',
];

// Maps backend BonusEligibility enum values to frontend display strings
export const BONUS_ELIGIBILITY_FROM_BACKEND: Record<string, BonusEligibility> = {
  CLIENT: 'Client',
  INTERNAL_APPROVED: 'Internal Approved',
  CLIENT_NON_BILLABLE: 'Client Non-Billable',
};

// Maps frontend display strings to backend BonusEligibility enum values
export const BONUS_ELIGIBILITY_TO_BACKEND: Record<BonusEligibility, string> = {
  Client: 'CLIENT',
  'Internal Approved': 'INTERNAL_APPROVED',
  'Client Non-Billable': 'CLIENT_NON_BILLABLE',
};
