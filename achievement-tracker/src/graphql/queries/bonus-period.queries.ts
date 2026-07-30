import { gql } from 'apollo-angular';
import type {
  BonusPeriodFinanceApprovalLogResponse,
  BonusPeriodFinanceApprovalLogVars,
  CapOverrideHistoryResponse,
  CapOverrideHistoryVars,
  FinanceEntryHistoryResponse,
  FinanceEntryHistoryVars,
  GetBonusPeriodResponse,
  GetBonusPeriodVars,
  JustEndedBonusPeriodResponse,
  ListBonusPeriodsResponse,
  ListBonusPeriodsVars,
} from '@core/types/bonus-period.types';

export const LIST_BONUS_PERIODS = gql<ListBonusPeriodsResponse, ListBonusPeriodsVars>`
  query BonusPeriods($input: BonusPeriodPageInput!) {
    bonusPeriods(input: $input) {
      content {
        id
        code
        startDate
        endDate
        status
        createdAt
        updatedAt
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;

const AUDIT_LOG_FIELDS = `
        id
        actor {
          id
          fullName
          email
        }
        entityType
        entityId
        action
        beforeState
        afterState
        stateDiff
        performedAt
`;

export const CAP_OVERRIDE_HISTORY = gql<CapOverrideHistoryResponse, CapOverrideHistoryVars>`
  query CapOverrideHistory($bonusPeriodId: ID!, $input: PageInput!) {
    capOverrideHistory(bonusPeriodId: $bonusPeriodId, input: $input) {
      content {
        id
        employee {
          id
          fullName
          email
        }
        periodMonth
        periodYear
        oldMaxBonus
        newMaxBonus
        appliedBy {
          id
          fullName
          email
        }
        appliedAt
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;

export const FINANCE_ENTRY_HISTORY = gql<FinanceEntryHistoryResponse, FinanceEntryHistoryVars>`
  query FinanceEntryHistory($bonusPeriodId: ID!, $input: PageInput!) {
    financeEntryHistory(bonusPeriodId: $bonusPeriodId, input: $input) {
      content {
        ${AUDIT_LOG_FIELDS}
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;

export const BONUS_PERIOD_FINANCE_APPROVAL_LOG = gql<
  BonusPeriodFinanceApprovalLogResponse,
  BonusPeriodFinanceApprovalLogVars
>`
  query BonusPeriodFinanceApprovalLog($bonusPeriodId: ID!) {
    bonusPeriodFinanceApprovalLog(bonusPeriodId: $bonusPeriodId) {
      ${AUDIT_LOG_FIELDS}
    }
  }
`;

export const JUST_ENDED_BONUS_PERIOD = gql<JustEndedBonusPeriodResponse, Record<string, never>>`
  query JustEndedBonusPeriod {
    justEndedBonusPeriod {
      id
      code
      startDate
      endDate
      status
    }
  }
`;

export const GET_BONUS_PERIOD = gql<GetBonusPeriodResponse, GetBonusPeriodVars>`
  query BonusPeriod($id: ID!) {
    bonusPeriod(id: $id) {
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
        type
        bonusEligibility
      }
      createdBy {
        id
        fullName
        email
      }
      createdAt
      updatedAt
    }
  }
`;
