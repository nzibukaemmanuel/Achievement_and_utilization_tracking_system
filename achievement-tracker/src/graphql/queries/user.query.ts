import { GetCurrentUserResponse } from '@core/types/user.types';
import { gql } from 'apollo-angular';
export const GET_CURRENT_USER = gql<GetCurrentUserResponse, void>`
  query GetCurrentUser {
    getCurrentUser {
      fullName
      email
      role
    }
  }
`;
