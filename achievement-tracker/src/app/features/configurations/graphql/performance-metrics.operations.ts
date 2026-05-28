import { gql } from 'apollo-angular';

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
