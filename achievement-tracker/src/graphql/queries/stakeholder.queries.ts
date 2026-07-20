import { gql } from 'apollo-angular';
import type { GetStakeholdersResponse, StakeholderPageInput } from '@core/types/stakeholder.types';

export const GET_STAKEHOLDERS = gql<GetStakeholdersResponse, StakeholderPageInput>`
  query GetStakeholders($input: StakeholderPageInput!) {
    stakeholders(input: $input) {
      content {
        id
        name
        email
        title
        projects {
          id
        }
      }
      meta {
        totalElements
        totalPages
        currentPage
      }
    }
  }
`;
