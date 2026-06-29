import { gql } from 'apollo-angular';
import type {
  UpdateSeniorityLevelBonusAmountsResponse,
  UpdateSeniorityLevelBonusAmountsVars,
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
      updatedAt
    }
  }
`;
