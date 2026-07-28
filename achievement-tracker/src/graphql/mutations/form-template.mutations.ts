import { gql } from 'apollo-angular';
import type {
  CreateFormTemplateResponse,
  CreateFormTemplateVars,
  UpdateFormTemplateResponse,
  UpdateFormTemplateVars,
  PublishFormTemplateResponse,
  CreateFormTemplateVersionResponse,
  ActivateFormTemplateResponse,
  DeactivateFormTemplateResponse,
  DeleteFormTemplateResponse,
  AddQuestionResponse,
  AddQuestionVars,
  UpdateQuestionResponse,
  UpdateQuestionVars,
  DeleteQuestionResponse,
  ReorderQuestionsResponse,
  ReorderQuestionsVars,
} from '@core/types/form-template.types';
import { GqlWithId } from '@core/types/gql-page.types';

export const CREATE_FORM_TEMPLATE = gql<CreateFormTemplateResponse, CreateFormTemplateVars>`
  mutation CreateFormTemplate($input: CreateFormTemplateInput!) {
    createFormTemplate(input: $input) {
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

export const UPDATE_FORM_TEMPLATE = gql<UpdateFormTemplateResponse, UpdateFormTemplateVars>`
  mutation UpdateFormTemplate($id: ID!, $input: UpdateFormTemplateInput!) {
    updateFormTemplate(id: $id, input: $input) {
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

export const PUBLISH_FORM_TEMPLATE = gql<PublishFormTemplateResponse, GqlWithId>`
  mutation PublishFormTemplate($id: ID!) {
    publishFormTemplate(id: $id) {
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

export const CREATE_FORM_TEMPLATE_VERSION = gql<CreateFormTemplateVersionResponse, GqlWithId>`
  mutation CreateFormTemplateVersion($id: ID!) {
    createFormTemplateVersion(id: $id) {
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

export const ACTIVATE_FORM_TEMPLATE = gql<ActivateFormTemplateResponse, GqlWithId>`
  mutation ActivateFormTemplate($id: ID!) {
    activateFormTemplate(id: $id) {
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

export const DEACTIVATE_FORM_TEMPLATE = gql<DeactivateFormTemplateResponse, GqlWithId>`
  mutation DeactivateFormTemplate($id: ID!) {
    deactivateFormTemplate(id: $id) {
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

export const DELETE_FORM_TEMPLATE = gql<DeleteFormTemplateResponse, GqlWithId>`
  mutation DeleteFormTemplate($id: ID!) {
    deleteFormTemplate(id: $id) {
      message
    }
  }
`;

export const ADD_QUESTION = gql<AddQuestionResponse, AddQuestionVars>`
  mutation AddQuestion($input: AddQuestionInput!) {
    addQuestion(input: $input) {
      id
      type
      label
      helpText
      required
      position
      config
      isSatisfactionQuestion
    }
  }
`;

export const UPDATE_QUESTION = gql<UpdateQuestionResponse, UpdateQuestionVars>`
  mutation UpdateQuestion($input: UpdateQuestionInput!) {
    updateQuestion(input: $input) {
      id
      type
      label
      helpText
      required
      position
      config
      isSatisfactionQuestion
    }
  }
`;

export const DELETE_QUESTION = gql<DeleteQuestionResponse, GqlWithId>`
  mutation DeleteQuestion($id: ID!) {
    deleteQuestion(id: $id) {
      message
    }
  }
`;

export const REORDER_QUESTIONS = gql<ReorderQuestionsResponse, ReorderQuestionsVars>`
  mutation ReorderQuestions($input: ReorderQuestionsInput!) {
    reorderQuestions(input: $input) {
      id
      type
      label
      helpText
      required
      position
      config
      isSatisfactionQuestion
    }
  }
`;
