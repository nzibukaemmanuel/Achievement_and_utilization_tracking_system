import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type {
  GqlUser,
  UserRole,
  CreateUserResponse,
  CreateUserVars,
  GetUsersResponse,
  GetUsersVars,
  UpdateUserRoleResponse,
  UpdateUserRoleVars,
  RemoveUserRoleResponse,
  RemoveUserRoleVars,
} from '@core/types/user.types';
import { GET_USERS } from '@graphql/queries/user.query';
import { CREATE_USER, UPDATE_USER_ROLE, REMOVE_USER_ROLE } from '@graphql/mutations/user.mutations';

@Injectable({ providedIn: 'root' })
export class UserRoleService {
  private readonly apollo = inject(Apollo);

  public async createUser(email: string, role: UserRole): Promise<GqlUser> {
    const { data } = await firstValueFrom(
      this.apollo.mutate<CreateUserResponse, CreateUserVars>({
        mutation: CREATE_USER,
        variables: { email: email.toLowerCase(), role },
      }),
    );
    if (!data?.createUser) throw new Error('Failed to create user.');
    return data.createUser;
  }

  public async getUsers(): Promise<GqlUser[]> {
    const { data } = await firstValueFrom(
      this.apollo.query<GetUsersResponse, GetUsersVars>({
        query: GET_USERS,
        fetchPolicy: 'network-only',
        variables: {
          input: { page: 0, pageSize: 1000, sortBy: 'fullName', sortDirection: 'ASC' },
        },
      }),
    );
    return data?.users.content ?? [];
  }

  public async updateUserRole(id: string, role: UserRole): Promise<GqlUser> {
    const { data } = await firstValueFrom(
      this.apollo.mutate<UpdateUserRoleResponse, UpdateUserRoleVars>({
        mutation: UPDATE_USER_ROLE,
        variables: { id, role },
      }),
    );
    if (!data?.updateUserRole) throw new Error('Failed to update user role.');
    return data.updateUserRole as GqlUser;
  }

  public async removeUserRole(id: string): Promise<GqlUser> {
    const { data } = await firstValueFrom(
      this.apollo.mutate<RemoveUserRoleResponse, RemoveUserRoleVars>({
        mutation: REMOVE_USER_ROLE,
        variables: { id },
      }),
    );
    if (!data?.removeUserRole) throw new Error('Failed to remove user role.');
    return data.removeUserRole as GqlUser;
  }
}
