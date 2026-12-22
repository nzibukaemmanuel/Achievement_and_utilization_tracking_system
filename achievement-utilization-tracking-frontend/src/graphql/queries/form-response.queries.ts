import { gql } from 'apollo-angular';
import type {
  GetFormResponseResponse,
  GetFormResponseVars,
  GetFormResponsesResponse,
  GetFormResponsesVars,
} from '@core/types/form-response.types';

export const GET_FORM_RESPONSES = gql<GetFormResponsesResponse, GetFormResponsesVars>`
  query GetFormResponses($input: FormResponsePageInput!) {
    formResponses(input: $input) {
      content {
        id
        formTemplate {
          id
          title
        }
        project {
          id
          name
        }
        piPeriod {
          id
          code
        }
        stakeholder {
          id
          name
          email
        }
        overallScore
        createdAt
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_FORM_RESPONSE = gql<GetFormResponseResponse, GetFormResponseVars>`
  query GetFormResponse($id: ID!) {
    formResponse(id: $id) {
      id
      formTemplate {
        id
        title
      }
      project {
        id
        name
      }
      piPeriod {
        id
        code
      }
      stakeholder {
        id
        name
        email
      }
      answers {
        id
        question {
          id
          type
          label
          helpText
          required
          position
          config
          isSatisfactionQuestion
        }
        rowKey
        value
      }
      overallScore
      createdAt
    }
  }
`;
