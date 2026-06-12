import { gql } from 'apollo-angular';
import type {
  GetPiEarnedBonusesResponse,
  GetPiEarnedBonusesVars,
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars,
} from '@core/types/bonus-scores.types';

export const GET_PI_EARNED_BONUSES = gql<GetPiEarnedBonusesResponse, GetPiEarnedBonusesVars>`
  query PiEarnedBonuses($input: PiEarnedBonusPageInput!) {
    piEarnedBonuses(input: $input) {
      content {
        id
        employee {
          id
          fullName
          seniorityLevel {
            name
            clientBillableAmt
          }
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

export const GET_MONTHLY_EARNED_BONUSES = gql<
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars
>`
  query MonthlyEarnedBonuses($input: MonthlyEarnedBonusPageInput!) {
    monthlyEarnedBonuses(input: $input) {
      content {
        id
        periodMonth
        periodYear
        score
        amount
        maxBonus
        seniorityLevel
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
