import { gql } from 'apollo-angular';
import type {
  GetEarnedBonusesResponse,
  GetEarnedBonusesVars,
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars,
} from '@core/types/bonus-scores.types';

export const GET_EARNED_BONUSES = gql<GetEarnedBonusesResponse, GetEarnedBonusesVars>`
  query EarnedBonuses($input: PiEarnedBonusPageInput!) {
    piEarnedBonuses(input: $input) {
      content {
        id
        employee {
          id
          fullName
        }
        score
        amount
        maxBonus
        maxPercentOfSalary
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;

export const GET_MONTHLY_EARNED_BONUSES = gql<
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars
>`
  query MonthlyEarnedBonuses($input: MonthlyEarnedBonusPageInput!) {
    monthlyEarnedBonuses(input: $input) {
      content {
        employeeId
        primary {
          id
          employee {
            id
            fullName
          }
          periodMonth
          periodYear
          score
          amount
          maxBonus
          seniorityLevel
        }
        extras {
          id
          employee {
            id
            fullName
          }
          periodMonth
          periodYear
          score
          amount
          maxBonus
          seniorityLevel
        }
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;
