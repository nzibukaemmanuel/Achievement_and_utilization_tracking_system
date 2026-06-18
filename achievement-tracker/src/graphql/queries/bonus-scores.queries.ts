import { gql } from 'apollo-angular';
import type {
  GetPiEarnedBonusesResponse,
  GetPiEarnedBonusesVars,
} from '@core/types/bonus-scores.types';

export const GET_PI_EARNED_BONUSES = gql<GetPiEarnedBonusesResponse, GetPiEarnedBonusesVars>`
  query PiEarnedBonuses($input: PiEarnedBonusPageInput!) {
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
