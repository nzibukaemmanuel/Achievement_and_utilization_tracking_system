import { gql } from 'apollo-angular';

export const LIST_PI_PERIODS = gql`
  query ListPiPeriods($input: PiPageInput) {
    piPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
        status
      }
      meta {
        currentPage
        pageSize
        totalElements
        totalPages
      }
    }
  }
`;

export const CREATE_PI_PERIOD = gql`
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

export const UPDATE_PI_PERIOD = gql`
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

export const DELETE_PI_PERIOD = gql`
  mutation DeletePiPeriod($id: Int) {
    deletePiPeriod(id: $id) {
      message
    }
  }
`;
