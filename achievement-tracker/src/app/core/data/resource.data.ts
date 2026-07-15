import { BonusEligibility } from '@core/types/project.types';
import { ResourcePageTab } from '@core/types/resource.types';
import { FilterOption } from '@core/types/filter-option.types';
import type { TableColumn } from '@core/types/table.types';
import type { SonarProject } from '@core/types/sonar-project.types';
import { toTitleCase } from '@helpers/string.utils';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import { Country } from '@core/types/employee.types';

export const RESOURCE_PAGE_TABS: { id: ResourcePageTab; label: string }[] = [
  { id: 'projects', label: 'Projects' },
  { id: 'clock-it', label: 'Clock-IT Data' },
  { id: 'employees', label: 'Employees' },
  { id: 'sonar-projects', label: 'Sonar Projects' },
];

export const PROJECT_TYPE_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Types' },
  { value: 'External', label: 'Client' },
  { value: 'Internal', label: 'Internal' },
];

// Maps backend ProjectType enum values ('External'/'Internal') to frontend display labels
export const PROJECT_TYPE_LABELS: Record<string, string> = {
  External: 'Client',
  Internal: 'Internal',
};

export const BONUS_ELIGIBILITY_OPTIONS: BonusEligibility[] = ['Client', 'Client Non-Billable'];

export const COUNTRY_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All countries' },
  { value: 'Ghana', label: 'Ghana' },
  { value: 'Rwanda', label: 'Rwanda' },
];

export const COUNTRY_FROM_BACKEND: Record<string, Country> = {
  GHANA: 'Ghana',
  RWANDA: 'Rwanda',
};

export const INTERNAL_BONUS_ELIGIBILITY_OPTIONS: BonusEligibility[] = ['Internal Approved'];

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

// ── Clock-IT data ─────────────────────────────────────────────────────────────

export const CLOCK_IT_LAST_SYNCED_DATE = '';

export const CLOCK_IT_PROJECT_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All projects' },
];

// ── Sonar Projects data ───────────────────────────────────────────────────────

export const SONAR_LINKED_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'linked', label: 'Linked' },
  { value: 'unlinked', label: 'Unlinked' },
];

export const SONAR_PROJECT_COLUMNS: TableColumn<SonarProject>[] = [
  { header: 'Sonar Project', cell: (sp) => toTitleCase(sp.name), colWidth: 'w-2/5' },
  { header: 'Project', cell: (sp) => sp.linkedProjectName ?? '-', colWidth: 'w-2/5' },
];

// ── Employee data ─────────────────────────────────────────────────────────────

export { SENIORITY_CODE_TO_LEVEL as SENIORITY_LEVEL_FROM_BACKEND } from '@core/types/seniority-level.types';

export const POSITION_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All positions' },
  { value: SeniorityLevel.JuniorAssociate, label: SeniorityLevel.JuniorAssociate },
  { value: SeniorityLevel.Associate, label: SeniorityLevel.Associate },
  { value: SeniorityLevel.SeniorAssociate, label: SeniorityLevel.SeniorAssociate },
  { value: SeniorityLevel.Expert, label: SeniorityLevel.Expert },
  { value: SeniorityLevel.Principal, label: SeniorityLevel.Principal },
];
