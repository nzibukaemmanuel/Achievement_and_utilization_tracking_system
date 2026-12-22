import { FrameworkStatus } from '@core/enums/framework-status.enum';
import { FilterOption } from '@core/types/filter-option.types';
import { ColumnDef, ScoringFramework } from '@core/types/configuration.types';
import { TableColumn, TableStatusConfig } from '@core/types/table.types';
import { TabItem } from '@core/types/tab-nav.types';

export const POSITIONS: string[] = [
  'Expert',
  'Senior Associate',
  'Principal',
  'Junior Associate',
  'Associate',
];

// ── Configuration tabs ────────────────────────────────────────────────────────

export const CONFIGURATION_TABS: TabItem[] = [
  { label: 'Scoring Frameworks', route: 'scoring-frameworks' },
  { label: 'Feedback Templates', route: 'feedback-templates' },
  { label: 'Bonus', route: 'bonus-configuration' },
  { label: 'Role Management', route: 'role-management' },
  { label: 'Audit Log', route: 'audit-log' },
];

// ── Filter options ────────────────────────────────────────────────────────────

export const CONFIGURATIONS_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: FrameworkStatus.Active, label: FrameworkStatus.Active },
  { value: FrameworkStatus.Deactivated, label: FrameworkStatus.Deactivated },
];

// ── Scoring framework columns ─────────────────────────────────────────────────

export const FRAMEWORK_COLUMNS: readonly ColumnDef[] = [
  { id: 'pi-objectives', name: 'PI Objectives', visible: true },
  { id: 'operational-stability', name: 'Operational Stability', visible: true },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction', visible: true },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', visible: true },
  { id: 'security-rating', name: 'Security Rating', visible: true },
  { id: 'ai-usage', name: 'AI Usage', visible: true },
  { id: 'code-quality', name: 'Code Quality', visible: true },
  { id: 'team-performance', name: 'Team Performance', visible: true },
  { id: 'customer-satisfaction', name: 'Customer Satisfaction', visible: true },
];

// ── Scoring framework table config ────────────────────────────────────────────

export const SCORING_FRAMEWORK_COLUMNS: TableColumn<ScoringFramework>[] = [
  { header: 'Scoring Framework', cell: (f) => f.name },
  { header: 'Created At', cell: (f) => f.createdAt },
  { header: 'Created By', cell: (f) => f.createdBy },
];

export const SCORING_FRAMEWORK_STATUS_CONFIG: TableStatusConfig<ScoringFramework> = {
  value: (f) => f.status,
  activeValue: FrameworkStatus.Active,
  activeClasses: 'border-green-200 bg-green-50 text-green-800',
  inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
};
