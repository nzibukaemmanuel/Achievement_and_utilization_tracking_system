import { gql } from 'apollo-angular';
import type {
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
