import { AvailableMetric, PerformanceMetric } from '@configurations/types/metric.types';

export const DEFAULT_METRIC_WEIGHT = 0.08;

export const SEED_METRICS: readonly Readonly<PerformanceMetric>[] = [
  { id: 'pi-objectives', name: 'PI Objectives', weight: DEFAULT_METRIC_WEIGHT },
  { id: 'operational-stability', name: 'Operational Stability', weight: DEFAULT_METRIC_WEIGHT },
  {
    id: 'stakeholder-satisfaction',
    name: 'Stakeholder Satisfaction',
    weight: DEFAULT_METRIC_WEIGHT,
  },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', weight: DEFAULT_METRIC_WEIGHT },
  { id: 'security-rating', name: 'Security Rating', weight: DEFAULT_METRIC_WEIGHT },
  { id: 'ai-usage', name: 'AI Usage', weight: DEFAULT_METRIC_WEIGHT },
];

export const AVAILABLE_METRICS: readonly Readonly<AvailableMetric>[] = [
  { id: 'pi-objectives', name: 'PI Objectives' },
  { id: 'operational-stability', name: 'Operational Stability' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports' },
  { id: 'security-rating', name: 'Security Rating' },
  { id: 'ai-usage', name: 'AI Usage' },
  { id: 'code-quality', name: 'Code Quality' },
  { id: 'team-performance', name: 'Team Performance' },
  { id: 'customer-satisfaction', name: 'Customer Satisfaction' },
];
