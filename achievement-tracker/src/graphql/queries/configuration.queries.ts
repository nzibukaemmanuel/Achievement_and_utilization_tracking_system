import { gql } from 'apollo-angular';
import type {
  GetAllPerformanceMetricsResponse,
  GetPerformanceMetricsPageResponse,
  GetPerformanceMetricsPageVars,
  GetScoringFrameworksResponse,
  GetScoringFrameworksVars,
  GetScoringFrameworkResponse,
} from '@core/types/configuration.types';
import { GqlWithId } from '@core/types/gql-page.types';

export const GET_ALL_PERFORMANCE_METRICS = gql<GetAllPerformanceMetricsResponse, undefined>`
  query GetAllPerformanceMetrics {
    allPerformanceMetrics(input: { page: 0 }) {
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
    performanceMetrics(input: { page: 0 }) {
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
    requiredPerformanceMetrics {
      id
      name
      isActive
    }
  }
`;

export const GET_PERFORMANCE_METRICS_PAGE = gql<
  GetPerformanceMetricsPageResponse,
  GetPerformanceMetricsPageVars
>`
  query GetPerformanceMetricsPage($input: PerformanceMetricPageInput!) {
    performanceMetricsPage(input: $input) {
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

export const GET_SCORING_FRAMEWORKS = gql<GetScoringFrameworksResponse, GetScoringFrameworksVars>`
  query GetScoringFrameworks($page: PageInput!) {
    scoringFrameworks(input: $page) {
      content {
        id
        name
        isActive
        createdAt
        createdBy {
          id
          fullName
        }
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_SCORING_FRAMEWORK = gql<GetScoringFrameworkResponse, GqlWithId>`
  query GetScoringFramework($id: ID!) {
    scoringFramework(id: $id) {
      id
      name
      isActive
      createdAt
      createdBy {
        id
        fullName
      }
      metricConfigurations {
        id
        metric {
          id
          name
        }
        weight
      }
      piPeriods {
        id
        code
      }
    }
  }
`;
