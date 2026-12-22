import { FrameworkStatus } from '@core/enums/framework-status.enum';
import { GqlPage, PageInput } from './gql-page.types';
import { PiStatus } from './pi.types';

// ── UI / display layer ────────────────────────────────────────────────────────

/** The scoring framework list selections kept in the URL so a reload or shared link restores them. */
export type FrameworkListUrlState = {
  search: string;
  status: string;
  page: number;
  pageSize: number;
};

export type GlobalMetricStatus = 'Active' | 'Deactivated';

export type GlobalMetric = {
  readonly id: string;
  readonly name: string;
  readonly status: GlobalMetricStatus;
};

export interface PerformanceMetric {
  id: string;
  name: string;
  weight: number;
}

export interface ScoringFramework {
  id: string;
  name: string;
  weights: Record<string, number>;
  createdAt: string;
  createdBy: string;
  status: `${FrameworkStatus}`;
}

export type FrameworkMetricRow = { id: string; configId: string; name: string; weight: number };

export interface ScoringFrameworkDetail {
  id: string;
  name: string;
  status: 'Active' | 'Deactivated';
  metrics: FrameworkMetricRow[];
  /** The PI codes the framework is attached to, or null when they could not be read. */
  piCodes: string[] | null;
}

export interface ColumnDef {
  id: string;
  name: string;
  visible: boolean;
}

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
  performanceMetrics: GqlPage<GqlPerformanceMetric>;
  requiredPerformanceMetrics: GqlPerformanceMetric[];
};

export type GetPerformanceMetricsPageResponse = {
  performanceMetricsPage: GqlPage<GqlPerformanceMetric>;
};

export type GetPerformanceMetricsPageVars = {
  input: {
    search?: string;
    isActive?: boolean;
    page?: PageInput;
  };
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

export type DeleteScoringFrameworkResponse = {
  deleteScoringFramework: { message: string };
};

export type CreateScoringFrameworkVars = {
  input: { name: string; metrics: MetricWeightInput[] };
};
// Single scoring framework query
export type GetScoringFrameworkResponse = {
  scoringFramework: GqlScoringFramework;
};

export type GetPiCodesResponse = {
  piPeriods: {
    content: { id: string; code: string; status?: PiStatus }[];
    meta?: { totalPages: number };
  };
};

export type GetPiCodesVars = {
  input: { page: { page: number; pageSize: number } };
};

export type GetPiFrameworkIdsResponse = {
  piPeriod: { id: string; scoringFrameworks: { id: string }[] } | null;
};

export type GetScoringFrameworkMetricsResponse = {
  scoringFramework: { id: string; metricConfigurations: GqlMetricConfiguration[] };
};

// Activate scoring framework mutation
export type ActivateScoringFrameworkResponse = {
  activateScoringFramework: GqlScoringFramework;
};

// Deactivate scoring framework mutation
export type DeactivateScoringFrameworkResponse = {
  deactivateScoringFramework: GqlScoringFramework;
};

// Update scoring framework mutation
export type UpdateScoringFrameworkResponse = {
  updateScoringFramework: GqlScoringFramework;
};

export type UpdateScoringFrameworkVars = {
  id: string;
  input: { name?: string; metrics?: MetricWeightInput[] };
};
