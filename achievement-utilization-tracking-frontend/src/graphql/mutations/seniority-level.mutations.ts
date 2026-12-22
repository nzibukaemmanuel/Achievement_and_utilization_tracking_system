import { gql } from 'apollo-angular';
import type {
  UpdateSeniorityLevelBonusAmountsResponse,
  UpdateSeniorityLevelBonusAmountsVars,
  UpdateSeniorityLevelBonusEligibilityResponse,
  UpdateSeniorityLevelBonusEligibilityVars,
} from '@core/types/seniority-level.types';

export const UPDATE_SENIORITY_LEVEL_BONUS_AMOUNTS = gql<
  UpdateSeniorityLevelBonusAmountsResponse,
  UpdateSeniorityLevelBonusAmountsVars
>`
  mutation UpdateSeniorityLevelBonusAmounts(
    $id: ID!
    $clientBillableAmt: Float
    $clientNonBillableAmt: Float
    $internalApprovedAmt: Float
  ) {
    updateSeniorityLevelBonusAmounts(
      id: $id
      clientBillableAmt: $clientBillableAmt
      clientNonBillableAmt: $clientNonBillableAmt
      internalApprovedAmt: $internalApprovedAmt
    ) {
      id
      name
      country
      clientBillableAmt
      clientNonBillableAmt
      internalApprovedAmt
      bonusEligible
      updatedAt
    }
  }
`;

export const UPDATE_SENIORITY_LEVEL_BONUS_ELIGIBILITY = gql<
  UpdateSeniorityLevelBonusEligibilityResponse,
  UpdateSeniorityLevelBonusEligibilityVars
>`
  mutation UpdateSeniorityLevelBonusEligibility($id: ID!, $bonusEligible: Boolean!) {
    updateSeniorityLevelBonusEligibility(id: $id, bonusEligible: $bonusEligible) {
      id
      name
      country
      clientBillableAmt
      clientNonBillableAmt
      internalApprovedAmt
      bonusEligible
      updatedAt
    }
  }
`;
