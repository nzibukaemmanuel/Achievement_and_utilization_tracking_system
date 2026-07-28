import { gql } from 'apollo-angular';
import type {
  AssignClientProjectsResponse,
  AssignClientProjectsVars,
  AssignPiPeriodResponse,
  AssignPiPeriodVars,
  CloseBonusPeriodResponse,
  CloseBonusPeriodVars,
  CreateBonusPeriodResponse,
  CreateBonusPeriodVars,
  DeleteBonusPeriodResponse,
  DeleteBonusPeriodVars,
  FinalizeStaffingCapsResponse,
  FinalizeStaffingCapsVars,
  SubmitFinanceApprovalResponse,
  SubmitFinanceApprovalVars,
  UnassignClientProjectsResponse,
  UnassignPiPeriodResponse,
  UnassignPiPeriodVars,
  UpdateBonusPeriodResponse,
  UpdateBonusPeriodVars,
} from '@core/types/bonus-period.types';

const BONUS_PERIOD_LIST_FIELDS = `
  id
  code
  startDate
  endDate
  status
  createdAt
  updatedAt
`;

const BONUS_PERIOD_DETAIL_FIELDS = `
  id
  code
  startDate
  endDate
  status
  piPeriod {
    id
    code
    startDate
    endDate
    status
  }
  clientProjects {
    id
    name
  }
  createdBy {
    id
    fullName
    email
  }
  createdAt
  updatedAt
`;

export const CREATE_BONUS_PERIOD = gql<CreateBonusPeriodResponse, CreateBonusPeriodVars>`
  mutation CreateBonusPeriod($input: CreateBonusPeriodInput!) {
    createBonusPeriod(input: $input) {
      ${BONUS_PERIOD_LIST_FIELDS}
    }
  }
`;

export const UPDATE_BONUS_PERIOD = gql<UpdateBonusPeriodResponse, UpdateBonusPeriodVars>`
  mutation UpdateBonusPeriod($id: ID!, $input: UpdateBonusPeriodInput!) {
    updateBonusPeriod(id: $id, input: $input) {
      ${BONUS_PERIOD_LIST_FIELDS}
    }
  }
`;

export const DELETE_BONUS_PERIOD = gql<DeleteBonusPeriodResponse, DeleteBonusPeriodVars>`
  mutation DeleteBonusPeriod($id: ID!) {
    deleteBonusPeriod(id: $id) {
      message
    }
  }
`;

export const FINALIZE_STAFFING_CAPS = gql<FinalizeStaffingCapsResponse, FinalizeStaffingCapsVars>`
  mutation FinalizeStaffingCaps($id: ID!) {
    finalizeStaffingCaps(id: $id) {
      ${BONUS_PERIOD_LIST_FIELDS}
    }
  }
`;

export const SUBMIT_FINANCE_APPROVAL = gql<
  SubmitFinanceApprovalResponse,
  SubmitFinanceApprovalVars
>`
  mutation SubmitFinanceApproval($id: ID!) {
    submitFinanceApproval(id: $id) {
      ${BONUS_PERIOD_LIST_FIELDS}
    }
  }
`;

export const CLOSE_BONUS_PERIOD = gql<CloseBonusPeriodResponse, CloseBonusPeriodVars>`
  mutation CloseBonusPeriod($id: ID!) {
    closeBonusPeriod(id: $id) {
      ${BONUS_PERIOD_LIST_FIELDS}
    }
  }
`;

export const ASSIGN_PI_PERIOD_TO_BONUS_PERIOD = gql<AssignPiPeriodResponse, AssignPiPeriodVars>`
  mutation AssignPiPeriodToBonusPeriod($input: AssignPiPeriodInput!) {
    assignPiPeriodToBonusPeriod(input: $input) {
      ${BONUS_PERIOD_DETAIL_FIELDS}
    }
  }
`;

export const UNASSIGN_PI_PERIOD_FROM_BONUS_PERIOD = gql<
  UnassignPiPeriodResponse,
  UnassignPiPeriodVars
>`
  mutation UnassignPiPeriodFromBonusPeriod($bonusPeriodId: ID!) {
    unassignPiPeriodFromBonusPeriod(bonusPeriodId: $bonusPeriodId) {
      ${BONUS_PERIOD_DETAIL_FIELDS}
    }
  }
`;

export const ASSIGN_CLIENT_PROJECTS_TO_BONUS_PERIOD = gql<
  AssignClientProjectsResponse,
  AssignClientProjectsVars
>`
  mutation AssignClientProjectsToBonusPeriod($input: AssignClientProjectsInput!) {
    assignClientProjectsToBonusPeriod(input: $input) {
      ${BONUS_PERIOD_DETAIL_FIELDS}
    }
  }
`;

export const UNASSIGN_CLIENT_PROJECTS_FROM_BONUS_PERIOD = gql<
  UnassignClientProjectsResponse,
  AssignClientProjectsVars
>`
  mutation UnassignClientProjectsFromBonusPeriod($input: AssignClientProjectsInput!) {
    unassignClientProjectsFromBonusPeriod(input: $input) {
      ${BONUS_PERIOD_DETAIL_FIELDS}
    }
  }
`;
