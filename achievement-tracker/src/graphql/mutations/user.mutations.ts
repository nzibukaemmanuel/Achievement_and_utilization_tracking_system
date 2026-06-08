import { gql } from 'apollo-angular';
import type {
  CreateUserResponse,
  CreateUserVars,
  UpdateUserRoleResponse,
  UpdateUserRoleVars,
  RemoveUserRoleResponse,
  RemoveUserRoleVars,
} from '@core/types/user.types';

export const CREATE_USER = gql<CreateUserResponse, CreateUserVars>`
  mutation CreateUser($email: String!, $role: UserRole) {
    createUser(email: $email, role: $role) {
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

export const UPDATE_USER_ROLE = gql<UpdateUserRoleResponse, UpdateUserRoleVars>`
  mutation UpdateUserRole($id: ID!, $role: UserRole!) {
    updateUserRole(id: $id, role: $role) {
      id
      fullName
      email
      role
      roleAssignedAt
      roleAssignedBy {
        id
        fullName
      }
    }
  }
`;

export const REMOVE_USER_ROLE = gql<RemoveUserRoleResponse, RemoveUserRoleVars>`
  mutation RemoveUserRole($id: ID!) {
    removeUserRole(id: $id) {
      id
      fullName
      email
      role
      roleAssignedAt
    }
  }
`;
