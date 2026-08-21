import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withHooks, withMethods } from '@ngrx/signals';
import { UserRoleService } from '@core/services/user/user-role.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { UserRole } from '@core/types/user.types';

export const RoleManagementStore = signalStore(
  withComputed(() => {
    const service = inject(UserRoleService);
    return {
      users: computed(() => service.users()),
      loading: computed(() => service.loading()),
    };
  }),
  withMethods(() => {
    const service = inject(UserRoleService);
    const toast = inject(ToastService);

    return {
      async load(): Promise<void> {
        try {
          await service.load();
        } catch {
          toast.error('Failed to load users.');
        }
      },

      async addUser(email: string, role: UserRole): Promise<void> {
        try {
          await service.addUser(email, role);
          toast.success('User created successfully.');
        } catch {
          toast.error('Failed to create user.');
        }
      },

      async updateRole(id: string, role: UserRole): Promise<void> {
        try {
          await service.updateRole(id, role);
          toast.success('Role updated successfully.');
        } catch {
          toast.error('Failed to update role.');
        }
      },

      async removeRole(id: string): Promise<void> {
        try {
          await service.removeRole(id);
          toast.success('Role removed successfully.');
        } catch {
          toast.error('Failed to remove role.');
        }
      },
    };
  }),
  withHooks({
    onInit() {
      void inject(UserRoleService).loadIfNeeded();
    },
  }),
);
