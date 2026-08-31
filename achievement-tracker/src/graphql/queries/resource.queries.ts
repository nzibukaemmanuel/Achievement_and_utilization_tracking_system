import { gql } from 'apollo-angular';
import type {
  GetEmployeesResponse,
  GetAssignmentsResponse,
  GetProjectsResponse,
  GetProjectDetailResponse,
  GetClockItEntriesResponse,
  GetPiPeriodsResponse,
  PiPageInput,
  EmployeePageInput,
  ClockitPageInput,
  ProjectPageInput,
  AssignmentPageInput,
} from '@core/types/resource.types';

export const GET_EMPLOYEES = gql<GetEmployeesResponse, EmployeePageInput>`
  query GetEmployees($input: EmployeePageInput!) {
    employees(input: $input) {
      content {
        id
        fullName
        seniorityLevel {
          id
          name
        }
        country
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_ASSIGNMENTS = gql<GetAssignmentsResponse, AssignmentPageInput>`
  query GetAssignments($input: AssignmentPageInput!) {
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

export const GET_PROJECTS = gql<GetProjectsResponse, ProjectPageInput>`
  query GetProjects($input: ProjectPageInput!) {
    projects(input: $input) {
      content {
        id
        externalId
        name
        clientName
        type
        bonusEligibility
        status
        startDate
        endDate
        createdAt
        updatedAt
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_PROJECT_DETAIL = gql<GetProjectDetailResponse, { id: string }>`
  query GetProjectDetail($id: ID!) {
    project(id: $id) {
      id
      externalId
      name
      clientName
      type
      bonusEligibility
      status
      startDate
      endDate
      createdAt
      updatedAt
      piPeriods {
        id
        code
        status
      }
    }
  }
`;

export const GET_CLOCK_IT_ENTRIES = gql<GetClockItEntriesResponse, ClockitPageInput>`
  query GetClockItEntries($input: ClockitPageInput!) {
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

export const GET_PI_PERIODS = gql<GetPiPeriodsResponse, PiPageInput>`
  query GetPiPeriods($input: PiPageInput!) {
    piPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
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
