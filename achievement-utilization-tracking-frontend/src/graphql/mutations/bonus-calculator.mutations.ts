import { gql } from 'apollo-angular';
import type {
  ComputeIndividualMonthlyScoresResponse,
  ComputeIndividualMonthlyScoresVars,
} from '@core/types/bonus-calculator.types';

export const COMPUTE_INDIVIDUAL_MONTHLY_SCORES = gql<
  ComputeIndividualMonthlyScoresResponse,
  ComputeIndividualMonthlyScoresVars
>`
  mutation ComputeIndividualMonthlyScores($bonusPeriodId: ID!) {
    computeIndividualMonthlyScores(bonusPeriodId: $bonusPeriodId) {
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
      capacityPercent
      seniorityLevel
      bonusEligibility
      score
      maxBonus
      weightedAmount
      numberOfDays
      computedAt
    }
  }
`;
