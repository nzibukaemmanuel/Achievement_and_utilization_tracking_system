import { gql } from 'apollo-angular';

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
