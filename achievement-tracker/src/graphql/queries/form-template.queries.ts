import { gql } from 'apollo-angular';
import type {
  GetFormTemplatesResponse,
  GetFormTemplatesVars,
  GetFormTemplateResponse,
} from '@core/types/form-template.types';
import { GqlWithId } from '@core/types/gql-page.types';

export const GET_FORM_TEMPLATES = gql<GetFormTemplatesResponse, GetFormTemplatesVars>`
  query GetFormTemplates($input: FormTemplatePageInput!) {
    formTemplates(input: $input) {
      content {
        id
        lineageId
        title
        description
        status
        version
        isActive
        createdBy {
          id
          fullName
        }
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

export const GET_FORM_TEMPLATE = gql<GetFormTemplateResponse, GqlWithId>`
  query GetFormTemplate($id: ID!) {
    formTemplate(id: $id) {
      id
      lineageId
      parentVersion {
        id
      }
      title
      description
      status
      version
      isActive
      createdBy {
        id
        fullName
      }
      questions {
        id
        type
        label
        helpText
        required
        position
        config
        isSatisfactionQuestion
      }
      createdAt
    }
  }
`;
