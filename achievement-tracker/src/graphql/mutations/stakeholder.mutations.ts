import { gql } from 'apollo-angular';
import type {
  CreateStakeholderResponse,
  CreateStakeholderVars,
  UpdateStakeholderResponse,
  UpdateStakeholderVars,
  DeleteStakeholderResponse,
  DeleteStakeholderVars,
} from '@core/types/stakeholder.types';

export const CREATE_STAKEHOLDER = gql<CreateStakeholderResponse, CreateStakeholderVars>`
  mutation CreateStakeholder($input: CreateStakeholderInput!) {
    createStakeholder(input: $input) {
      id
      name
      email
      title
    }
  }
`;

export const UPDATE_STAKEHOLDER = gql<UpdateStakeholderResponse, UpdateStakeholderVars>`
  mutation UpdateStakeholder($id: ID!, $input: UpdateStakeholderInput!) {
    updateStakeholder(id: $id, input: $input) {
      id
      name
      email
      title
    }
  }
`;

export const DELETE_STAKEHOLDER = gql<DeleteStakeholderResponse, DeleteStakeholderVars>`
  mutation DeleteStakeholder($id: ID!) {
    deleteStakeholder(id: $id) {
      message
    }
  }
`;
