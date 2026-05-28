import { gql } from 'apollo-angular';
import type {
  GetAllPerformanceMetricsResponse,
  GetPerformanceMetricsResponse,
  GetPerformanceMetricsVars,
  GetScoringFrameworksResponse,
  GetScoringFrameworksVars,
  GetScoringFrameworkResponse,
  GetScoringFrameworkVars,
} from '@core/types/configuration.types';

export const GET_ALL_PERFORMANCE_METRICS = gql<GetAllPerformanceMetricsResponse, undefined>`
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

export const GET_PERFORMANCE_METRICS = gql<
  GetPerformanceMetricsResponse,
  GetPerformanceMetricsVars
>`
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

export const GET_SCORING_FRAMEWORKS = gql<GetScoringFrameworksResponse, GetScoringFrameworksVars>`
  query GetScoringFrameworks($page: PageInput) {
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

export const GET_SCORING_FRAMEWORK = gql<GetScoringFrameworkResponse, GetScoringFrameworkVars>`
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
