import { gql } from 'apollo-angular';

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

export const GET_ALL_PERFORMANCE_METRICS = gql`
  query GetAllPerformanceMetrics {
    allPerformanceMetrics {
      content {
        id
        name
        isActive
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_PERFORMANCE_METRICS = gql`
  query GetPerformanceMetrics($page: PageInput) {
    performanceMetrics(input: $page) {
      content {
        id
        name
        isActive
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const CREATE_PERFORMANCE_METRIC = gql`
  mutation CreatePerformanceMetric($input: CreatePerformanceMetricInput!) {
    createPerformanceMetric(input: $input) {
      id
      name
      isActive
    }
  }
`;

export const UPDATE_PERFORMANCE_METRIC = gql`
  mutation UpdatePerformanceMetric($id: ID!, $input: UpdatePerformanceMetricInput!) {
    updatePerformanceMetric(id: $id, input: $input) {
      id
      name
      isActive
    }
  }
`;

export const DEACTIVATE_PERFORMANCE_METRIC = gql`
  mutation DeactivatePerformanceMetric($id: ID!) {
    deactivatePerformanceMetric(id: $id) {
      id
      name
      isActive
    }
  }
`;
