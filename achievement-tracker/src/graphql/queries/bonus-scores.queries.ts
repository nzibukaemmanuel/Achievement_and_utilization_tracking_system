import { gql } from 'apollo-angular';
import type {
  GetEarnedBonusesResponse,
  GetEarnedBonusesVars,
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars,
} from '@core/types/bonus-scores.types';

export const MINIMAL_EMPLOYEE = `
  employee {
    id
    fullName
    country
  }
`;

export const PAGE_META = `
  meta {
    currentPage
    totalElements
    totalPages
  }
`;

export const GET_EARNED_BONUSES = gql<GetEarnedBonusesResponse, GetEarnedBonusesVars>`
  query EarnedBonuses($input: PiEarnedBonusPageInput!) {
    piEarnedBonuses(input: $input) {
      content {
        id
        ${MINIMAL_EMPLOYEE}
        score
        amount
        maxBonus
        maxPercentOfSalary
      }
      ${PAGE_META}
    }
  }
`;

const MONTHLY_EARNED_BONUS_FIELDS = `
    id
    ${MINIMAL_EMPLOYEE}
    periodMonth
    periodYear
    score
    amount
    maxBonus
    seniorityLevel
`;

export const GET_MONTHLY_EARNED_BONUSES = gql<
  GetMonthlyEarnedBonusesResponse,
  GetMonthlyEarnedBonusesVars
>`
  query MonthlyEarnedBonuses($input: MonthlyEarnedBonusPageInput!) {
    monthlyEarnedBonuses(input: $input) {
      content {
        employeeId
        primary { ${MONTHLY_EARNED_BONUS_FIELDS} }
        extras { ${MONTHLY_EARNED_BONUS_FIELDS} }
      }
      ${PAGE_META}
    }
  }
`;
