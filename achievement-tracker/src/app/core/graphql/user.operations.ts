import { gql } from 'apollo-angular';

export interface GqlCurrentUser {
  fullName: string;
  email: string;
  role: string;
}

export interface GetCurrentUserResponse {
  getCurrentUser: GqlCurrentUser;
}

export const GET_CURRENT_USER = gql`
  query GetCurrentUser {
    getCurrentUser {
      fullName
      email
      role
    }
  }
`;
