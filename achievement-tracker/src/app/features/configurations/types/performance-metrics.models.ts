export interface GqlPageMeta {
  totalElements: number;
  totalPages: number;
  currentPage: number;
}

export interface GqlPerformanceMetric {
  id: string;
  name: string;
  isActive: boolean;
}

export interface GqlPerformanceMetricPage {
  content: GqlPerformanceMetric[];
  meta: GqlPageMeta;
}

export interface GetPerformanceMetricsResponse {
  performanceMetrics: GqlPerformanceMetricPage;
}

export interface GetAllPerformanceMetricsResponse {
  allPerformanceMetrics: GqlPerformanceMetricPage;
}

export interface CreatePerformanceMetricResponse {
  createPerformanceMetric: GqlPerformanceMetric;
}

export interface UpdatePerformanceMetricResponse {
  updatePerformanceMetric: GqlPerformanceMetric;
}

export interface DeactivatePerformanceMetricResponse {
  deactivatePerformanceMetric: GqlPerformanceMetric;
}

export interface CreatePerformanceMetricVars {
  input: { name: string };
}

export interface UpdatePerformanceMetricVars {
  id: string;
  input: { name?: string };
}

export interface DeactivatePerformanceMetricVars {
  id: string;
}
