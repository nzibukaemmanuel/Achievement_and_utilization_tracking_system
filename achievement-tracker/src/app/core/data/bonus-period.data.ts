import { FilterOption } from '@core/types/filter-option.types';
import type { BonusPeriodDetailTab } from '@core/types/store.types';
import type { UserRole } from '@core/types/user.types';
import {
  ADMIN_AND_FINANCE,
  ADMIN_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
} from '@helpers/permissions';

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

export const BONUS_PERIOD_DETAIL_TABS: {
  value: BonusPeriodDetailTab;
  label: string;
  allowedRoles: readonly UserRole[];
}[] = [
  { value: 'client', label: 'Client Projects', allowedRoles: ADMIN_STAFFING_AND_FINANCE },
  { value: 'internal', label: 'Internal Projects', allowedRoles: ADMIN_STAFFING_AND_FINANCE },
  { value: 'cap-history', label: 'Cap Override History', allowedRoles: ADMIN_AND_STAFFING },
  { value: 'finance-history', label: 'Finance Entry History', allowedRoles: ADMIN_AND_FINANCE },
];

export const BONUS_PERIOD_STATUS_BADGE_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  UPCOMING: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
  COMPUTING: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
  FINANCE_REVIEW: 'bg-purple-50 border-purple-100 text-purple-800',
  FINALIZED: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
  CLOSED: 'bg-brandGray-100 border-brandGray-200 text-brandGray-600',
};

export const DEFAULT_BONUS_PERIOD_STATUS_BADGE_CLASSES =
  'bg-brandGray-50 border-brandGray-100 text-brandGray-800';
