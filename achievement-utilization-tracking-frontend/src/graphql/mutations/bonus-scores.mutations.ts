import { gql } from 'apollo-angular';
import type {
  OverrideBonusCapResponse,
  OverrideBonusCapVars,
} from '@core/types/bonus-scores.types';

export const OVERRIDE_BONUS_CAP = gql<OverrideBonusCapResponse, OverrideBonusCapVars>`
  mutation OverrideBonusCap($input: OverrideBonusCapInput!) {
    overrideBonusCap(input: $input) {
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
`;
