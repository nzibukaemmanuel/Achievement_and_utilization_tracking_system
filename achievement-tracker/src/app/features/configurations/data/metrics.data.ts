import type { AvailableMetric } from '@configurations/types/metric.types';

export const AVAILABLE_METRICS: AvailableMetric[] = [
  { id: 'pi-objectives', name: 'PI Objectives' },
  { id: 'code-quality', name: 'Code Quality' },
  { id: 'operational-stability', name: 'Operational Stability' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports' },
  { id: 'security-rating', name: 'Security Rating' },
  { id: 'ai-usage', name: 'AI Usage' },
  { id: 'team-velocity', name: 'Team Velocity' },
  { id: 'deployment-frequency', name: 'Deployment Frequency' },
];
