import { gql } from 'apollo-angular';
import type { GqlPageMeta } from './performance-metrics.operations';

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

export const GET_SCORING_FRAMEWORKS = gql`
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
        metricConfigurations {
          id
          metric {
            id
            name
          }
          weight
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

export const CREATE_SCORING_FRAMEWORK = gql`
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

export const UPDATE_SCORING_FRAMEWORK = gql`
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

export const DELETE_SCORING_FRAMEWORK = gql`
  mutation DeleteScoringFramework($id: ID!) {
    deleteScoringFramework(id: $id) {
      message
    }
  }
`;
