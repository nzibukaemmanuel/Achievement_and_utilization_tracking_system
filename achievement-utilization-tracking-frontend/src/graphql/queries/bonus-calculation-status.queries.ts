import { gql } from 'apollo-angular';
import type {
  GetBonusCalculationStatusResponse,
  GetBonusCalculationStatusVars,
} from '@core/types/bonus-calculation-status.types';

export const GET_BONUS_CALCULATION_STATUS = gql<
  GetBonusCalculationStatusResponse,
  GetBonusCalculationStatusVars
>`
  query BonusCalculationStatus($bonusPeriodId: ID!) {
    bonusCalculationStatus(bonusPeriodId: $bonusPeriodId) {
      bonusPeriodId
      status
      noNewUpdate
      lastAttemptAt
      errorMessage
    }
  }
`;
