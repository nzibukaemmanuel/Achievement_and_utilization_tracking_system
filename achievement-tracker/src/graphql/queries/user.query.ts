import { gql } from 'apollo-angular';
import type {
  GetCurrentUserResponse,
  GetUsersResponse,
  GetUsersVars,
  GetUserResponse,
  GetUserVars,
} from '@core/types/user.types';

export const GET_CURRENT_USER = gql<GetCurrentUserResponse, void>`
  query GetCurrentUser {
    getCurrentUser {
      fullName
      email
      role
    }
  }
`;

export const GET_USERS = gql<GetUsersResponse, GetUsersVars>`
  query GetUsers($input: PageInput!) {
    users(input: $input) {
      content {
        id
        fullName
        email
        role
        roleAssignedAt
        roleAssignedBy {
          id
          fullName
        }
        isActive
      }
      meta {
        currentPage
        totalPages
        totalElements
        pageSize
        isFirst
        isLast
      }
    }
  }
`;

export const GET_USER = gql<GetUserResponse, GetUserVars>`
  query GetUser($id: ID!) {
    user(id: $id) {
      id
      fullName
      email
      role
      roleAssignedAt
      roleAssignedBy {
        id
        fullName
      }
      isActive
    }
  }
`;
