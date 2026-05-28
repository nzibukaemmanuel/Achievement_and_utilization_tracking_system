import { GqlPage, PageInput } from './gql-page.types';

export type GqlPerformanceMetric = {
  id: string;
  name: string;
  isActive: boolean;
};

export type GqlMetricConfiguration = {
  id: string;
  metric: { id: string; name: string };
  weight: number;
};

export type GqlScoringFramework = {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  createdBy: { id: string; fullName: string };
  metricConfigurations: GqlMetricConfiguration[];
  piPeriods?: { id: string; code: string }[];
};

export type MetricWeightInput = {
  metricId: string;
  weight: number;
};

// Performance Metrics query/mutation types
export type GetAllPerformanceMetricsResponse = {
  allPerformanceMetrics: GqlPage<GqlPerformanceMetric>;
};

export type GetPerformanceMetricsResponse = {
  performanceMetrics: GqlPage<GqlPerformanceMetric>;
};

export type GetPerformanceMetricsVars = {
  page?: PageInput;
};

export type CreatePerformanceMetricResponse = {
  createPerformanceMetric: GqlPerformanceMetric;
};

export type UpdatePerformanceMetricResponse = {
  updatePerformanceMetric: GqlPerformanceMetric;
};

export type CreatePerformanceMetricVars = {
  input: { name: string };
};

export type UpdatePerformanceMetricVars = {
  id: string;
  input: { name?: string; isActive?: boolean };
};

// Scoring Frameworks query/mutation types
export type GetScoringFrameworksResponse = {
  scoringFrameworks: GqlPage<GqlScoringFramework>;
};

export type GetScoringFrameworksVars = {
  page?: PageInput;
};

export type CreateScoringFrameworkResponse = {
  createScoringFramework: GqlScoringFramework;
};

export type UpdateScoringFrameworkResponse = {
  updateScoringFramework: GqlScoringFramework;
};

export type DeleteScoringFrameworkResponse = {
  deleteScoringFramework: { message: string };
};

export type CreateScoringFrameworkVars = {
  input: { name: string; metrics: MetricWeightInput[] };
};

export type UpdateScoringFrameworkVars = {
  id: string;
  input: { name?: string; isActive?: boolean };
};

export type DeleteScoringFrameworkVars = {
  id: string;
};

// Single scoring framework query
export type GetScoringFrameworkResponse = {
  scoringFramework: GqlScoringFramework;
};

export type GetScoringFrameworkVars = {
  id: string;
};

// Activate scoring framework mutation
export type ActivateScoringFrameworkResponse = {
  activateScoringFramework: GqlScoringFramework;
};

export type ActivateScoringFrameworkVars = {
  id: string;
};
