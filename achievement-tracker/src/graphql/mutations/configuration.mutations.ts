import { gql } from 'apollo-angular';
import type {
  CreatePerformanceMetricResponse,
  CreatePerformanceMetricVars,
  UpdatePerformanceMetricResponse,
  UpdatePerformanceMetricVars,
  CreateScoringFrameworkResponse,
  CreateScoringFrameworkVars,
  UpdateScoringFrameworkResponse,
  UpdateScoringFrameworkVars,
  DeleteScoringFrameworkResponse,
  DeleteScoringFrameworkVars,
  ActivateScoringFrameworkResponse,
  ActivateScoringFrameworkVars,
} from '@core/types/configuration.types';

export const CREATE_PERFORMANCE_METRIC = gql<
  CreatePerformanceMetricResponse,
  CreatePerformanceMetricVars
>`
  mutation CreatePerformanceMetric($input: CreatePerformanceMetricInput!) {
    createPerformanceMetric(input: $input) {
      id
      name
      isActive
    }
  }
`;

export const UPDATE_PERFORMANCE_METRIC = gql<
  UpdatePerformanceMetricResponse,
  UpdatePerformanceMetricVars
>`
  mutation UpdatePerformanceMetric($id: ID!, $input: UpdatePerformanceMetricInput!) {
    updatePerformanceMetric(id: $id, input: $input) {
      id
      name
      isActive
    }
  }
`;

export const CREATE_SCORING_FRAMEWORK = gql<
  CreateScoringFrameworkResponse,
  CreateScoringFrameworkVars
>`
  mutation CreateScoringFramework($input: CreateScoringFrameworkInput!) {
    createScoringFramework(input: $input) {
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

export const UPDATE_SCORING_FRAMEWORK = gql<
  UpdateScoringFrameworkResponse,
  UpdateScoringFrameworkVars
>`
  mutation UpdateScoringFramework($id: ID!, $input: UpdateScoringFrameworkInput!) {
    updateScoringFramework(id: $id, input: $input) {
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

export const DELETE_SCORING_FRAMEWORK = gql<
  DeleteScoringFrameworkResponse,
  DeleteScoringFrameworkVars
>`
  mutation DeleteScoringFramework($id: ID!) {
    deleteScoringFramework(id: $id) {
      message
    }
  }
`;

export const ACTIVATE_SCORING_FRAMEWORK = gql<
  ActivateScoringFrameworkResponse,
  ActivateScoringFrameworkVars
>`
  mutation ActivateScoringFramework($id: ID!) {
    activateScoringFramework(id: $id) {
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
