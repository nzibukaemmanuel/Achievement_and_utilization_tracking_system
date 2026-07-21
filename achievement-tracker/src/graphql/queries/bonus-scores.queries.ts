import { gql } from 'apollo-angular';
import type {
  GetEarnedBonusesResponse,
  GetEarnedBonusesVars,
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
      }
      meta {
        currentPage
        totalElements
        totalPages
      }
    }
  }
`;
