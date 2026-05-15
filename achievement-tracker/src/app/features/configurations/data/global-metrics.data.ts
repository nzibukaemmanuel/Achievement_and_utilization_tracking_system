import { GlobalMetric } from '@configurations/types/global-metric.types';

export const INITIAL_GLOBAL_METRICS: readonly GlobalMetric[] = [
  { id: 'pi-objectives', name: 'PI Objective', status: 'Active' },
  { id: 'operational-stability', name: 'Operational Stability', status: 'Active' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction', status: 'Active' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', status: 'Active' },
  { id: 'security-rating', name: 'Security Rating', status: 'Deactivated' },
  { id: 'ai-usage', name: 'AI Usage', status: 'Active' },
];
