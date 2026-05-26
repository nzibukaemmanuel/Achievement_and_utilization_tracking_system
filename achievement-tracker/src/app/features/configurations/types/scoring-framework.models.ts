import type { GqlPageMeta } from './performance-metrics.models';

export interface GqlMetricConfiguration {
  id: string;
  metric: { id: string; name: string };
  weight: number;
}

export interface GqlScoringFramework {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  createdBy: { id: string; fullName: string };
  metricConfigurations: GqlMetricConfiguration[];
}

export interface GqlScoringFrameworkPage {
  content: GqlScoringFramework[];
  meta: GqlPageMeta;
}

export interface GetScoringFrameworksResponse {
  scoringFrameworks: GqlScoringFrameworkPage;
}

export interface CreateScoringFrameworkResponse {
  createScoringFramework: GqlScoringFramework;
}

export interface UpdateScoringFrameworkResponse {
  updateScoringFramework: GqlScoringFramework;
}

export interface DeleteScoringFrameworkResponse {
  deleteScoringFramework: { message: string };
}

export interface MetricWeightInput {
  metricId: string;
  weight: number;
}

export interface CreateScoringFrameworkVars {
  input: { name: string; metrics: MetricWeightInput[] };
}

export interface UpdateScoringFrameworkVars {
  id: string;
  input: { name?: string; isActive?: boolean };
}

export interface DeleteScoringFrameworkVars {
  id: string;
}
