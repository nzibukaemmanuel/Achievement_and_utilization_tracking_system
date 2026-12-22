import { gql } from 'apollo-angular';
import type {
  GetBonusComputeSkipsResponse,
  GetBonusComputeSkipsVars,
  GetIndividualMonthlyScoresResponse,
  GetIndividualMonthlyScoresVars,
} from '@core/types/bonus-calculator.types';
import { MINIMAL_EMPLOYEE, PAGE_META } from './bonus-scores.queries';

export const INDIVIDUAL_MONTHLY_SCORE_FIELDS = `
  id
  ${MINIMAL_EMPLOYEE}
  project {
    id
    name
  }
  pta {
    taScore
  }
  periodMonth
  periodYear
  capacityPercent
  seniorityLevel
  bonusEligibility
  score
  maxBonus
  weightedAmount
  numberOfDays
  computedAt
  createdAt
  updatedAt
`;

export const GET_INDIVIDUAL_MONTHLY_SCORES = gql<
  GetIndividualMonthlyScoresResponse,
  GetIndividualMonthlyScoresVars
>`
  query IndividualMonthlyScores($input: IndividualMonthlyScorePageInput!) {
    individualMonthlyScores(input: $input) {
      content {
        employeeId
        primary { ${INDIVIDUAL_MONTHLY_SCORE_FIELDS} }
        extras { ${INDIVIDUAL_MONTHLY_SCORE_FIELDS} }
      }
      ${PAGE_META}
    }
  }
`;

export const GET_BONUS_COMPUTE_SKIPS = gql<GetBonusComputeSkipsResponse, GetBonusComputeSkipsVars>`
  query GetBonusComputeSkips($bonusPeriodId: ID!, $page: PageInput) {
    bonusComputeSkips(bonusPeriodId: $bonusPeriodId, page: $page) {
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
        reason
        detail
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;
