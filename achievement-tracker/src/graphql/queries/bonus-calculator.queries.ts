import { gql } from 'apollo-angular';
import type {
  GetIndividualMonthlyScoresResponse,
  GetIndividualMonthlyScoresVars,
} from '@core/types/bonus-calculator.types';

export const GET_INDIVIDUAL_MONTHLY_SCORES = gql<
  GetIndividualMonthlyScoresResponse,
  GetIndividualMonthlyScoresVars
>`
  query IndividualMonthlyScores($input: IndividualMonthlyScorePageInput!) {
    individualMonthlyScores(input: $input) {
      content {
        employeeId
        primary {
          id
          employee {
            id
            fullName
          }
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
          score
          maxBonus
          weightedAmount
          numberOfDays
          computedAt
          createdAt
          updatedAt
        }
        extras {
          id
          employee {
            id
            fullName
          }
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
          score
          maxBonus
          weightedAmount
          numberOfDays
          computedAt
          createdAt
          updatedAt
        }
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
