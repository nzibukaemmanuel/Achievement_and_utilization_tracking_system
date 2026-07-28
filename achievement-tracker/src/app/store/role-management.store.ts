import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { UserRoleService } from '@core/services/user/user-role.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { RoleAssignment } from '@core/types/role-management.types';
import type { GqlUser, UserRole } from '@core/types/user.types';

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

export const RoleManagementStore = signalStore(
  withState({ users: [] as RoleAssignment[], loading: false }),
  withMethods((store) => {
    const service = inject(UserRoleService);
    const toast = inject(ToastService);

    return {
      async addUser(email: string, role: UserRole): Promise<void> {
        try {
          await service.createUser(email, role);
          const raw = await service.getUsers();
          patchState(store, { users: raw.map(mapUser) });
          toast.success('User created successfully.');
        } catch {
          toast.error('Failed to create user.');
        }
      },

      async load(): Promise<void> {
        patchState(store, { loading: true });
        try {
          const raw = await service.getUsers();
          patchState(store, { users: raw.map(mapUser), loading: false });
        } catch {
          toast.error('Failed to load users.');
          patchState(store, { loading: false });
        }
      },

      async updateRole(id: string, role: UserRole): Promise<void> {
        try {
          const updated = await service.updateUserRole(id, role);
          patchState(store, (state) => ({
            users: state.users.map((u) => (u.id === id ? mapUser(updated) : u)),
          }));
          toast.success('Role updated successfully.');
        } catch {
          toast.error('Failed to update role.');
        }
      },

      async removeRole(id: string): Promise<void> {
        try {
          const updated = await service.removeUserRole(id);
          patchState(store, (state) => ({
            users: state.users.map((u) => (u.id === id ? mapUser(updated) : u)),
          }));
          toast.success('Role removed successfully.');
        } catch {
          toast.error('Failed to remove role.');
        }
      },
    };
  }),
);
