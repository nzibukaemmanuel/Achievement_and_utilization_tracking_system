import { gql } from 'apollo-angular';

export type GqlPiStatus = 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'FINALIZED';

export interface GqlPageMeta {
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
}

export interface GqlPiPeriod {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: GqlPiStatus;
}

export interface GqlPiPeriodPage {
  content: GqlPiPeriod[];
  meta: GqlPageMeta;
}

export interface ListPiPeriodsResponse {
  piPeriods: GqlPiPeriodPage;
}

export interface CreatePiPeriodResponse {
  createNewPiPeriod: GqlPiPeriod;
}

export interface UpdatePiPeriodResponse {
  updatePiPeriod: GqlPiPeriod;
}

export interface DeletePiPeriodResponse {
  deletePiPeriod: { message: string };
}

export interface ListPiPeriodsVars {
  input: {
    name?: string | null;
    status?: string | null;
    page: { page: number; pageSize: number };
  };
}

export interface CreatePiPeriodVars {
  input: { startDate: string; endDate: string; frameworkId: number };
}

export interface UpdatePiPeriodVars {
  id: number;
  input: { status?: GqlPiStatus; startDate?: string; endDate?: string; frameworkId?: number };
}

export interface DeletePiPeriodVars {
  id: number;
}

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
