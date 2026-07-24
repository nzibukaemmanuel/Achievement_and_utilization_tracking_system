import { ProjectScoreMetric } from '@core/types/pi.types';
import { PiDetailTab } from '@core/types/store.types';
import { FilterOption } from '@core/types/filter-option.types';

export const PI_STATUS_LABELS: Record<string, string> = {
  ONGOING: 'Ongoing',
  UPCOMING: 'Upcoming',
  COMPUTING: 'Computing',
  COMPLETED: 'Completed',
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

// Matches the backend's exact metric name (StringConstants.STAKEHOLDER_SATISFACTION_METRIC) —
// required in every scoring framework, its score is auto-computed from survey feedback, never
// manually entered.
export const STAKEHOLDER_SATISFACTION_METRIC = 'Stakeholders Satisfaction';

export const PROJECT_SCORE_METRICS: readonly ProjectScoreMetric[] = [
  { id: 'pi-objectives', name: 'PI Objectives' },
  { id: 'operational-stability', name: 'Operational Stability' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction' },
  { id: 'sonarqube', name: 'SonarQube' },
  { id: 'security-rating', name: 'Security Rating' },
  { id: 'ai-usage', name: 'AI Usage' },
  { id: 'target-achievement', name: 'Target Achievement' },
];
