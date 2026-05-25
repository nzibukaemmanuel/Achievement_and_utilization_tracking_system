import { gql } from 'apollo-angular';
import type { GqlPage } from '@core/graphql/gql-page.types';

export interface GqlEmployee {
  id: string;
  fullName: string;
  seniorityLevel: string | null;
  isActive: boolean;
}

export interface GqlAssignment {
  id: string;
  employee: { id: string };
  project: { id: string; name: string };
  startDate: string | null;
  endDate: string | null;
  capacity: number;
  status: string;
  billabilityStatus: string | null;
}

export interface GqlProject {
  id: string;
  name: string;
  clientName: string | null;
  type: string | null;
  bonusEligibility: string | null;
  status: string | null;
}

export interface GqlClockItEntry {
  id: string;
  employee: { id: string; fullName: string };
  project: { id: string; name: string };
  periodMonth: number;
  periodYear: number;
}

export interface GqlPiPeriod {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface GetEmployeesResponse {
  employees: GqlPage<GqlEmployee>;
}

export interface GetAssignmentsResponse {
  assignments: GqlPage<GqlAssignment>;
}

export interface GetProjectsResponse {
  projects: GqlPage<GqlProject>;
}

export interface GetClockItEntriesResponse {
  clockitEntries: GqlPage<GqlClockItEntry>;
}

export interface GetPiPeriodsResponse {
  piPeriods: GqlPage<GqlPiPeriod>;
}

export interface UpdateProjectBonusEligibilityResponse {
  updateProjectBonusEligibility: GqlProject;
}

export interface SyncClockItEntriesResponse {
  syncClockitEntries: { message: string };
}

export interface UpdateProjectBonusEligibilityVars {
  id: string;
  bonusEligibility: string;
}

export interface SyncClockItEntriesVars {
  piPeriodId: string;
}

export const GET_EMPLOYEES = gql`
  query GetEmployees($input: EmployeePageInput) {
    employees(input: $input) {
      content {
        id
        fullName
        seniorityLevel
        isActive
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_ASSIGNMENTS = gql`
  query GetAssignments($input: AssignmentPageInput) {
    assignments(input: $input) {
      content {
        id
        employee {
          id
        }
        project {
          id
          name
        }
        startDate
        endDate
        capacity
        status
        billabilityStatus
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_PROJECTS = gql`
  query GetProjects($input: ProjectPageInput) {
    projects(input: $input) {
      content {
        id
        name
        clientName
        type
        bonusEligibility
        status
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_CLOCK_IT_ENTRIES = gql`
  query GetClockItEntries($input: ClockitPageInput) {
    clockitEntries(input: $input) {
      content {
        id
        employee {
          id
          fullName
        }
        project {
          id
          name
        }
        periodMonth
        periodYear
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_PI_PERIODS = gql`
  query GetPiPeriods($input: PageInput) {
    piPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
        isActive
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const UPDATE_PROJECT_BONUS_ELIGIBILITY = gql`
  mutation UpdateProjectBonusEligibility($id: ID!, $bonusEligibility: BonusEligibility!) {
    updateProjectBonusEligibility(id: $id, bonusEligibility: $bonusEligibility) {
      id
      bonusEligibility
    }
  }
`;

export const SYNC_CLOCK_IT_ENTRIES = gql`
  mutation SyncClockItEntries($piPeriodId: ID!) {
    syncClockitEntries(piPeriodId: $piPeriodId) {
      message
    }
  }
`;
