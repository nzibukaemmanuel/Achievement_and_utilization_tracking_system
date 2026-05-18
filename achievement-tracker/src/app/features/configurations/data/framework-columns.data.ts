import { ColumnDef } from '@configurations/types/scoring-framework.types';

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
