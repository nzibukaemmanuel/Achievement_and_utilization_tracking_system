import type { BonusEligibility } from '@core/types/bonus-eligibility.types';
import type { FilterOption } from '@core/types/filter-option.types';

export const ELIGIBILITY_LABELS: Record<BonusEligibility, string> = {
  CLIENT_BILLABLE: 'Client Billable',
  CLIENT_NON_BILLABLE: 'Client Non-Billable',
  INTERNAL_BILLABLE: 'Internal Billable',
  INTERNAL_NON_BILLABLE: 'Internal Non-Billable',
};

export const ELIGIBILITY_NOT_SET_LABEL = 'Not Set';

export const ELIGIBILITY_ORDER: readonly BonusEligibility[] = [
  'CLIENT_BILLABLE',
  'CLIENT_NON_BILLABLE',
  'INTERNAL_BILLABLE',
  'INTERNAL_NON_BILLABLE',
];

export const ELIGIBILITY_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  ...ELIGIBILITY_ORDER.map((value) => ({
    value,
    label: ELIGIBILITY_LABELS[value],
  })),
];

export const ELIGIBILITY_BADGE_CLASSES: Record<BonusEligibility, string> = {
  CLIENT_BILLABLE: 'bg-brandSuccess-50 border border-brandSuccess-100 text-brandSuccess-800',
  CLIENT_NON_BILLABLE: 'bg-lightBlue-50 border border-lightBlue-100 text-lightBlue-800',
  INTERNAL_BILLABLE: 'bg-indigo-50 border border-indigo-100 text-indigo-800',
  INTERNAL_NON_BILLABLE: 'bg-brandGray-50 border border-brandGray-100 text-brandGray-800',
};

export const DEFAULT_ELIGIBILITY_BADGE_CLASSES =
  'bg-brandGray-50 border border-brandGray-100 text-brandGray-800';
