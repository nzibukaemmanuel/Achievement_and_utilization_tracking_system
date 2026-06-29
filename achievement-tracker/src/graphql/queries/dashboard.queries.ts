import { gql } from 'apollo-angular';
import type {
  GetDashboardSummaryResponse,
  GetDashboardPiListResponse,
  GetDashboardPiListVars,
  GetDashboardProjectsResponse,
  GetDashboardProjectsVars,
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars,
  GetWorkforceTrendResponse,
  GetWorkforceTrendVars,
  GetBonusExpenditureReportResponse,
  GetBonusExpenditureReportVars,
} from '@core/types/dashboard.types';

export const GET_DASHBOARD_SUMMARY = gql<GetDashboardSummaryResponse, Record<string, never>>`
  query GetDashboardSummary {
    dashboardSummary {
      activePiCode
      totalProjects
      totalScoringFrameworks
      totalPis
    }
  }
`;

export const GET_DASHBOARD_PI_LIST = gql<GetDashboardPiListResponse, GetDashboardPiListVars>`
  query GetDashboardPiList($input: PiPageInput!) {
    piPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
        status
        createdAt
      }
      meta {
        totalElements
      }
    }
  }
`;

export const GET_DASHBOARD_PROJECTS = gql<GetDashboardProjectsResponse, GetDashboardProjectsVars>`
  query GetDashboardProjects($input: ProjectPageInput!) {
    projects(input: $input) {
      content {
        id
        name
        type
        bonusEligibility
      }
      meta {
        totalElements
      }
    }
  }
`;

export const GET_TOP_PERFORMING_PROJECTS = gql<
  GetTopPerformingProjectsResponse,
  GetTopPerformingProjectsVars
>`
  query GetTopPerformingProjects($piPeriodId: ID) {
    topPerformingProjects(piPeriodId: $piPeriodId) {
      id
      name
      taScore
    }
  }
`;

export const GET_WORKFORCE_TREND = gql<GetWorkforceTrendResponse, GetWorkforceTrendVars>`
  query GetWorkforceTrend($filter: WorkforceTrendFilterInput!) {
    workforceTrend(filter: $filter) {
      piPeriodId
      piTotalHeadcount
      avgPerMonth
      largestGroup
      monthlyTotals {
        periodMonth
        periodYear
        total
      }
      rows {
        periodMonth
        periodYear
        projectCategory
        seniorityLevel
        headcount
        totalCapacity
      }
    }
  }
`;

export const GET_BONUS_EXPENDITURE_REPORT = gql<
  GetBonusExpenditureReportResponse,
  GetBonusExpenditureReportVars
>`
  query GetBonusExpenditureReport($filter: BonusExpenditureFilterInput!) {
    bonusExpenditureReport(filter: $filter) {
      piPeriodId
      country
      rows {
        periodMonth
        periodYear
        projectCategory
        seniorityLevel
        maxAmount
      }
      grandTotal
      bonusFteTotal
    }
  }
`;
