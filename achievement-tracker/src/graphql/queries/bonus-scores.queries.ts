import { gql } from 'apollo-angular';
import type {
  GetPiEarnedBonusesResponse,
  GetPiEarnedBonusesVars,
  GetBonusMonthlyScoresResponse,
  GetBonusMonthlyScoresVars,
} from '@core/types/bonus-scores.types';

export const GET_PI_EARNED_BONUSES = gql<GetPiEarnedBonusesResponse, GetPiEarnedBonusesVars>`
  query PiEarnedBonuses($input: PiEarnedBonusPageInput!) {
    piEarnedBonuses(input: $input) {
      content {
        id
        employee {
          id
          fullName
          email
        }
        score
        amount
        createdAt
        updatedAt
      }
      meta {
        length
        pageSize
        totalElements
        totalPages
        currentPage
        isFirst
        isLast
      }
    }
  }
`;

export const GET_BONUS_MONTHLY_SCORES = gql<GetBonusMonthlyScoresResponse, GetBonusMonthlyScoresVars>`
  query BonusMonthlyScores($input: IndividualMonthlyScorePageInput!) {
    individualMonthlyScores(input: $input) {
      content {
        employeeId
        primary {
          id
          employee {
            id
            fullName
            email
          }
          project {
            id
            name
          }
          periodMonth
          periodYear
          capacityPercent
          seniorityLevel
          score
          maxBonus
          weightedAmount
          numberOfDays
          computedAt
        }
        extras {
          id
          project {
            id
            name
          }
          periodMonth
          periodYear
          weightedAmount
        }
      }
      meta {
        length
        pageSize
        totalElements
        totalPages
        currentPage
        isFirst
        isLast
      }
    }
  }
`;
