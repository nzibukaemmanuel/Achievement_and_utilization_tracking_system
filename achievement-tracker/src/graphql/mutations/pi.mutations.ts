import { gql } from 'apollo-angular';
import {
  CreatePiPeriodResponse,
  CreatePiPeriodVars,
  UpdatePiPeriodResponse,
  UpdatePiPeriodVars,
  DeletePiPeriodResponse,
  DeletePiPeriodVars,
  UnassignProjectsFromPiPeriodResponse,
  UnassignProjectsFromPiPeriodVars,
  AssignProjectsToPiPeriodResponse,
  AssignProjectsToPiPeriodVars,
} from '@core/types/pi.types';

export const CREATE_PI_PERIOD = gql<CreatePiPeriodResponse, CreatePiPeriodVars>`
  mutation CreateNewPiPeriod($input: CreatePiPeriodInput) {
    createNewPiPeriod(input: $input) {
      id
      code
      startDate
      endDate
      status
    }
  }
`;

export const UPDATE_PI_PERIOD = gql<UpdatePiPeriodResponse, UpdatePiPeriodVars>`
  mutation UpdatePiPeriod($id: Int, $input: UpdatePiPeriodInput) {
    updatePiPeriod(id: $id, input: $input) {
      id
      code
      startDate
      endDate
      status
    }
  }
`;

export const DELETE_PI_PERIOD = gql<DeletePiPeriodResponse, DeletePiPeriodVars>`
  mutation DeletePiPeriod($id: Int) {
    deletePiPeriod(id: $id) {
      message
    }
  }
`;

export const UNASSIGN_PROJECTS_FROM_PI_PERIOD = gql<
  UnassignProjectsFromPiPeriodResponse,
  UnassignProjectsFromPiPeriodVars
>`
  mutation UnassignProjectsFromPiPeriod($piPeriodId: ID!, $projectIds: [ID!]!) {
    unassignProjectsFromPiPeriod(input: { piPeriodId: $piPeriodId, projectIds: $projectIds }) {
      id
      code
    }
  }
`;

export const ASSIGN_PROJECTS_TO_PI_PERIOD = gql<
  AssignProjectsToPiPeriodResponse,
  AssignProjectsToPiPeriodVars
>`
  mutation AssignProjectsToPiPeriod($piPeriodId: ID!, $projectIds: [ID!]!) {
    assignProjectsToPiPeriod(input: { piPeriodId: $piPeriodId, projectIds: $projectIds }) {
      id
      code
    }
  }
`;

