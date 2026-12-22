import { gql } from 'apollo-angular';
import type {
  GetEmployeesResponse,
  GetAssignmentsResponse,
  GetProjectsResponse,
  GetProjectDetailResponse,
  GetClockItEntriesResponse,
  GetClockItUnmatchedEntriesResponse,
  ClockItUnmatchedVars,
  GetPiPeriodsResponse,
  GetProjectFrameworkHistoryResponse,
  GetProjectFrameworkHistoryVars,
  GetProjectFrameworkAssignmentDetailsResponse,
  GetProjectFrameworkAssignmentDetailsVars,
  GetFrameworkScoreHistoryResponse,
  GetFrameworkScoreHistoryVars,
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
        status
        startDate
        endDate
        createdAt
        updatedAt
        framework {
          id
          name
        }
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
      status
      startDate
      endDate
      createdAt
      updatedAt
      piPeriods {
        id
        code
        status
        startDate
        endDate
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

/**
 * Clock-IT entries the sync could not match to an AUTS employee or project. The backend sorts them
 * newest period first, so no sort is sent.
 */
export const GET_CLOCK_IT_UNMATCHED_ENTRIES = gql<
  GetClockItUnmatchedEntriesResponse,
  ClockItUnmatchedVars
>`
  query GetClockItUnmatchedEntries($year: Int, $month: Int, $page: PageInput) {
    clockitUnmatchedEntries(year: $year, month: $month, page: $page) {
      content {
        id
        clockitEmployeeId
        clockitProjectId
        project {
          id
          name
        }
        periodMonth
        periodYear
        reason
        createdAt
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

export const GET_PROJECT_FRAMEWORK_HISTORY = gql<
  GetProjectFrameworkHistoryResponse,
  GetProjectFrameworkHistoryVars
>`
  query ProjectScoringFrameworkHistory($projectId: ID!, $page: PageInput) {
    projectScoringFrameworkHistory(projectId: $projectId, page: $page) {
      content {
        id
        assignedAt
        endedAt
        isCurrent
        piPeriod {
          id
        }
        scoringFramework {
          id
        }
        assignedBy {
          fullName
        }
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;

export const GET_PROJECT_FRAMEWORK_ASSIGNMENT_DETAILS = gql<
  GetProjectFrameworkAssignmentDetailsResponse,
  GetProjectFrameworkAssignmentDetailsVars
>`
  query ProjectFrameworkAssignmentDetails($projectId: ID!, $piPeriodId: ID!, $frameworkId: ID!) {
    projectFrameworkAssignmentDetails(
      projectId: $projectId
      piPeriodId: $piPeriodId
      frameworkId: $frameworkId
    ) {
      piPeriod {
        id
        code
        startDate
        endDate
        status
      }
      scoringFramework {
        id
        name
        isActive
      }
      assignment {
        id
        assignedAt
        endedAt
        isCurrent
        assignedBy {
          fullName
        }
      }
      metrics {
        id
        name
        weight
        achievedScore
      }
      targetAchievement {
        taScore
        computedAt
      }
    }
  }
`;

export const GET_FRAMEWORK_SCORE_HISTORY = gql<
  GetFrameworkScoreHistoryResponse,
  GetFrameworkScoreHistoryVars
>`
  query FrameworkScoreHistory($piPeriodId: ID!, $projectId: ID) {
    frameworkScoreHistory(piPeriodId: $piPeriodId, projectId: $projectId) {
      id
      projectId
      scoringFrameworkId
      scoringFrameworkName
      taScore
      computedAt
      replacedAt
      metricScores {
        id
        name
        weight
        achievedScore
      }
    }
  }
`;
