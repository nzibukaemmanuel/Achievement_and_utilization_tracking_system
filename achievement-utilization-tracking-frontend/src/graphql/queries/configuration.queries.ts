import { gql } from 'apollo-angular';
import type {
  GetAllPerformanceMetricsResponse,
  GetPerformanceMetricsPageResponse,
  GetPerformanceMetricsPageVars,
  GetScoringFrameworksResponse,
  GetScoringFrameworksVars,
  GetScoringFrameworkResponse,
  GetScoringFrameworkMetricsResponse,
  GetPiCodesResponse,
  GetPiCodesVars,
  GetPiFrameworkIdsResponse,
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

/**
 * A framework's metrics and weights only, for screens that need nothing else. Like
 * GET_SCORING_FRAMEWORK it leaves out `piPeriods`, which the backend currently fails to resolve
 * (HTTP 403); see GET_PI_CODES.
 */
export const GET_SCORING_FRAMEWORK_METRICS = gql<GetScoringFrameworkMetricsResponse, GqlWithId>`
  query GetScoringFrameworkMetrics($id: ID!) {
    scoringFramework(id: $id) {
      id
      metricConfigurations {
        id
        metric {
          id
          name
        }
        weight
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
    }
  }
`;

/**
 * The PI periods (id, code and status), used with GET_PI_FRAMEWORK_IDS to find which PIs use a framework.
 * The framework's own `piPeriods` field is not used because the backend currently answers it with
 * HTTP 403, while a PI's frameworks can be read.
 */
export const GET_PI_CODES = gql<GetPiCodesResponse, GetPiCodesVars>`
  query GetPiCodes($input: PiPageInput!) {
    piPeriods(input: $input) {
      content {
        id
        code
        status
      }
      meta {
        totalPages
      }
    }
  }
`;

/** The ids of the frameworks in one PI's pool. */
export const GET_PI_FRAMEWORK_IDS = gql<GetPiFrameworkIdsResponse, GqlWithId>`
  query GetPiFrameworkIds($id: ID!) {
    piPeriod(id: $id) {
      id
      scoringFrameworks {
        id
      }
    }
  }
`;
