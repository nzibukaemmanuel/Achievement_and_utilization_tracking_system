import { gql } from 'apollo-angular';
import type {
  CreateStakeholderResponse,
  CreateStakeholderVars,
  DeleteStakeholderResponse,
  DeleteStakeholderVars,
  AttachStakeholderToProjectsResponse,
  AttachStakeholderToProjectsVars,
  DetachStakeholderFromProjectsResponse,
  DetachStakeholderFromProjectsVars,
} from '@core/types/stakeholder.types';

export const CREATE_STAKEHOLDER = gql<CreateStakeholderResponse, CreateStakeholderVars>`
  mutation CreateStakeholder($input: CreateStakeholderInput!) {
    createStakeholder(input: $input) {
      id
      name
      email
      projects {
        id
      }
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

export const ATTACH_STAKEHOLDER_TO_PROJECTS = gql<
  AttachStakeholderToProjectsResponse,
  AttachStakeholderToProjectsVars
>`
  mutation AttachStakeholderToProjects($input: AttachStakeholderToProjectsInput!) {
    attachStakeholderToProjects(input: $input) {
      id
      name
      email
      projects {
        id
      }
    }
  }
`;

export const DETACH_STAKEHOLDER_FROM_PROJECTS = gql<
  DetachStakeholderFromProjectsResponse,
  DetachStakeholderFromProjectsVars
>`
  mutation DetachStakeholderFromProjects($input: DetachStakeholderFromProjectsInput!) {
    detachStakeholderFromProjects(input: $input) {
      id
      name
      email
      projects {
        id
      }
    }
  }
`;
