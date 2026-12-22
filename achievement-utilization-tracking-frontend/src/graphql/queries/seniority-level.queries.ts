import { gql } from 'apollo-angular';
import type {
  GetSeniorityLevelsResponse,
  GetSeniorityLevelsVars,
} from '@core/types/seniority-level.types';

export const GET_SENIORITY_LEVELS = gql<GetSeniorityLevelsResponse, GetSeniorityLevelsVars>`
  query GetSeniorityLevels($input: SeniorityLevelPageInput!) {
    seniorityLevels(input: $input) {
      content {
        id
        name
        country
        clientBillableAmt
        clientNonBillableAmt
        internalApprovedAmt
        bonusEligible
        createdAt
        updatedAt
      }
      meta {
        totalElements
        totalPages
        currentPage
        pageSize
        isFirst
        isLast
      }
    }
  }
`;
