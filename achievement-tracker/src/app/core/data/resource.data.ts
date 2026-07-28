import { BonusEligibility, Stakeholder } from '@core/types/project.types';
import { ResourcePageTab } from '@core/types/resource.types';
import { FilterOption } from '@core/types/filter-option.types';
import type { TableColumn } from '@core/types/table.types';
import type { SonarProject } from '@core/types/sonar-project.types';
import { toTitleCase } from '@helpers/string.utils';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import { Country } from '@core/types/employee.types';
import type { ProjectDetailTab } from '@core/types/store.types';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

export const LARGE_PAGE = { page: 0, pageSize: 1000 };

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

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  External: 'Client',
  Internal: 'Internal',
};

export const BONUS_ELIGIBILITY_OPTIONS: BonusEligibility[] = ['Client', 'Client Non-Billable'];

export const PROJECT_STATUS_BADGE_CLASSES: Record<string, string> = {
  Active: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  Inactive: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
};

export const PROJECT_DETAIL_TABS: { label: string; value: ProjectDetailTab; icon: IconName }[] = [
  { label: 'Program Increment', value: 'programIncrement', icon: 'calendar' },
  { label: 'Stakeholders', value: 'stakeholders', icon: 'users' },
];

export const MOCK_STAKEHOLDER_POOL: Stakeholder[] = [
  { id: 'sh-1', name: 'Ama Boateng', email: 'ama.boateng@amalitech.com' },
  { id: 'sh-2', name: 'Kwame Owusu', email: 'kwame.owusu@amalitech.com' },
  { id: 'sh-3', name: 'Efua Mensah', email: 'efua.mensah@amalitech.com' },
  { id: 'sh-4', name: 'Kojo Antwi', email: 'kojo.antwi@amalitech.com' },
  { id: 'sh-5', name: 'Abena Asante', email: 'abena.asante@amalitech.com' },
  { id: 'sh-6', name: 'Yaw Darko', email: 'yaw.darko@amalitech.com' },
  { id: 'sh-7', name: 'Adjoa Frimpong', email: 'adjoa.frimpong@amalitech.com' },
  { id: 'sh-8', name: 'Kofi Agyeman', email: 'kofi.agyeman@amalitech.com' },
  { id: 'sh-9', name: 'Akosua Sarpong', email: 'akosua.sarpong@amalitech.com' },
  { id: 'sh-10', name: 'Nana Yeboah', email: 'nana.yeboah@amalitech.com' },
];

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

export const BONUS_ELIGIBILITY_FROM_BACKEND: Record<string, BonusEligibility> = {
  CLIENT: 'Client',
  INTERNAL_APPROVED: 'Internal Approved',
  CLIENT_NON_BILLABLE: 'Client Non-Billable',
};

export const BONUS_ELIGIBILITY_TO_BACKEND: Record<BonusEligibility, string> = {
  Client: 'CLIENT',
  'Internal Approved': 'INTERNAL_APPROVED',
  'Client Non-Billable': 'CLIENT_NON_BILLABLE',
};

export const CLOCK_IT_LAST_SYNCED_DATE = '';

export const CLOCK_IT_PROJECT_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All projects' },
];

export const SONAR_LINKED_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'linked', label: 'Linked' },
  { value: 'unlinked', label: 'Unlinked' },
];

export const SONAR_PROJECT_COLUMNS: TableColumn<SonarProject>[] = [
  { header: 'Sonar Project', cell: (sp) => toTitleCase(sp.name), colWidth: 'w-2/5' },
  { header: 'Project', cell: (sp) => sp.linkedProjectName ?? '-', colWidth: 'w-2/5' },
];

export { SENIORITY_CODE_TO_LEVEL as SENIORITY_LEVEL_FROM_BACKEND } from '@core/types/seniority-level.types';

export const POSITION_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All positions' },
  { value: SeniorityLevel.JuniorAssociate, label: SeniorityLevel.JuniorAssociate },
  { value: SeniorityLevel.Associate, label: SeniorityLevel.Associate },
  { value: SeniorityLevel.SeniorAssociate, label: SeniorityLevel.SeniorAssociate },
  { value: SeniorityLevel.Expert, label: SeniorityLevel.Expert },
  { value: SeniorityLevel.Principal, label: SeniorityLevel.Principal },
];
