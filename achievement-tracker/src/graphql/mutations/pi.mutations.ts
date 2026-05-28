import { gql } from 'apollo-angular';
import type {
  CreatePiPeriodResponse,
  CreatePiPeriodVars,
  UpdatePiPeriodResponse,
  UpdatePiPeriodVars,
  DeletePiPeriodResponse,
  DeletePiPeriodVars,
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
