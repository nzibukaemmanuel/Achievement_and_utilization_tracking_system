import { ProjectScoreMetric } from '@core/types/pi.types';
import { PiDetailTab } from '@core/types/store.types';
import { FilterOption } from '@core/types/filter-option.types';
import type { TableStatusConfig } from '@core/types/table.types';

/**
 * Lets the PI form associate several scoring frameworks with one PI. All of them are sent to the
 * backend (`frameworkIds`) and listed on the PI's Overview tab.
 * Set to false to fall back to the single-select dropdown.
 */
export const MULTI_FRAMEWORK_PER_PI_ENABLED = true;

/**
 * Shows the "Assign Scoring Framework" action on a PI's projects (Admin and Delivery Coach only).
 * It calls `assignFrameworkToProjects`. Set to false to hide the action.
 */
export const ASSIGN_FRAMEWORK_TO_PROJECT_ENABLED = true;

export const PI_STATUS_LABELS: Record<string, string> = {
  ONGOING: 'Ongoing',
  UPCOMING: 'Upcoming',
  COMPUTING: 'Computing',
  COMPLETED: 'Completed',
};

export const PI_STATUS_TABLE_CONFIG: TableStatusConfig<{ status: string }> = {
  value: (item) => PI_STATUS_LABELS[item.status] ?? item.status,
  activeValue: 'Ongoing',
  activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
  classesMap: {
    Ongoing: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    Upcoming: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
    Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
    Completed: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
  },
};

export const STATUS_OPTIONS: FilterOption[] = [
  { value: '', label: 'All' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'COMPUTING', label: 'Computing' },
  { value: 'COMPLETED', label: 'Completed' },
];

export const PROJECT_TYPE_SCORE_FILTER_OPTIONS: FilterOption[] = [
  { value: 'external', label: 'External Project' },
  { value: 'internal', label: 'Internal Project' },
];

export const TABS: readonly { value: PiDetailTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'projects', label: 'Projects' },
  { value: 'project-scores', label: 'Project Scores' },
];

export const PROJECT_SCORE_METRICS: readonly ProjectScoreMetric[] = [
  { id: 'pi-objectives', name: 'PI Objectives' },
  { id: 'operational-stability', name: 'Operational Stability' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction' },
  { id: 'sonarqube', name: 'SonarQube' },
  { id: 'security-rating', name: 'Security Rating' },
  { id: 'ai-usage', name: 'AI Usage' },
  { id: 'target-achievement', name: 'Target Achievement' },
];

/** Shown wherever a project has no scoring framework assigned. */
export const NO_ACTIVE_FRAMEWORK_LABEL = 'No scoring framework assigned';
