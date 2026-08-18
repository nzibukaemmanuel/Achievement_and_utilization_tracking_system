import { Injectable, Signal, inject, signal } from '@angular/core';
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
import type { RoleAssignment } from '@core/types/role-management.types';

function mapUser(u: GqlUser): RoleAssignment {
  const displayName = u.fullName?.trim() || u.email.split('@')[0];
  const names = displayName.split(/\s+/);
  const initials =
    names.length >= 2
      ? `${names[0][0]}${names.at(-1)![0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase();

  return {
    id: u.id,
    userName: displayName,
    userEmail: u.email,
    userInitials: initials,
    role: u.role ?? 'STAFFING_TEAM',
    assignedAt: u.roleAssignedAt
      ? new Date(u.roleAssignedAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '—',
    assignedBy: u.roleAssignedBy?.fullName ?? 'System',
  };
}

@Injectable({ providedIn: 'root' })
export class UserRoleService {
  public readonly users: Signal<RoleAssignment[]>;
  public readonly loading: Signal<boolean>;

  private readonly _users = signal<RoleAssignment[]>([]);
  private readonly _loading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _apollo = inject(Apollo);

  constructor() {
    this.users = this._users.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async loadIfNeeded(): Promise<void> {
    if (this._hasLoaded()) return;
    await this.load();
  }

  public async load(): Promise<void> {
    this._loading.set(true);
    try {
      const raw = await this.fetchUsers();
      this._users.set(raw.map(mapUser));
    } finally {
      this._loading.set(false);
      this._hasLoaded.set(true);
    }
  }

  public async addUser(email: string, role: UserRole): Promise<void> {
    await this.createUser(email, role);
    const raw = await this.fetchUsers();
    this._users.set(raw.map(mapUser));
  }

  public async updateRole(id: string, role: UserRole): Promise<void> {
    const updated = await this.updateUserRole(id, role);
    this._users.update((list) => list.map((u) => (u.id === id ? mapUser(updated) : u)));
  }

  public async removeRole(id: string): Promise<void> {
    const updated = await this.removeUserRole(id);
    this._users.update((list) => list.map((u) => (u.id === id ? mapUser(updated) : u)));
  }

  private async createUser(email: string, role: UserRole): Promise<GqlUser> {
    const { data } = await firstValueFrom(
      this._apollo.mutate<CreateUserResponse, CreateUserVars>({
        mutation: CREATE_USER,
        variables: { email: email.toLowerCase(), role },
      }),
    );
    if (!data?.createUser) throw new Error('Failed to create user.');
    return data.createUser;
  }

  private async fetchUsers(): Promise<GqlUser[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetUsersResponse, GetUsersVars>({
        query: GET_USERS,
        fetchPolicy: 'network-only',
        variables: {
          input: { page: 0, pageSize: 1000, sortBy: 'fullName', sortDirection: 'ASC' },
        },
      }),
    );
    return data?.users.content ?? [];
  }

  private async updateUserRole(id: string, role: UserRole): Promise<GqlUser> {
    const { data } = await firstValueFrom(
      this._apollo.mutate<UpdateUserRoleResponse, UpdateUserRoleVars>({
        mutation: UPDATE_USER_ROLE,
        variables: { id, role },
      }),
    );
    if (!data?.updateUserRole) throw new Error('Failed to update user role.');
    return data.updateUserRole as GqlUser;
  }

  private async removeUserRole(id: string): Promise<GqlUser> {
    const { data } = await firstValueFrom(
      this._apollo.mutate<RemoveUserRoleResponse, RemoveUserRoleVars>({
        mutation: REMOVE_USER_ROLE,
        variables: { id },
      }),
    );
    if (!data?.removeUserRole) throw new Error('Failed to remove user role.');
    return data.removeUserRole as GqlUser;
  }
}
