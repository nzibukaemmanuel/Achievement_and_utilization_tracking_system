import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { UserRoleService } from '@core/services/user/user-role.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { UserRole } from '@core/types/user.types';
import type { RoleAssignment } from '@core/types/role-management.types';
import { buildPageNumbers } from '@helpers/pagination.utils';

type RoleManagementState = {
  searchQuery: string;
  roleFilter: string;
};

export const RoleManagementStore = signalStore(
  withState<RoleManagementState>({
    searchQuery: '',
    roleFilter: '',
  }),
  withComputed((store) => {
    const service = inject(UserRoleService);

    const matchedUsers = computed(() => {
      const query = store.searchQuery().toLowerCase().trim();
      const role = store.roleFilter();
      const source: readonly RoleAssignment[] = query ? service.users() : service.tableRows();
      return source.filter((item) => {
        const matchesSearch =
          !query ||
          item.userName.toLowerCase().includes(query) ||
          item.userEmail.toLowerCase().includes(query);
        const matchesRole = !role || item.role === role;
        return matchesSearch && matchesRole;
      });
    });

    const filteredUsers = computed(() => {
      if (!store.searchQuery().trim()) return matchedUsers();
      const start = (service.currentPage() - 1) * service.pageSize();
      return matchedUsers().slice(start, start + service.pageSize());
    });

    const isSearching = computed(() => !!store.searchQuery().trim());
    const totalElements = computed(() =>
      isSearching() ? matchedUsers().length : service.tableMeta().totalElements,
    );
    const totalPages = computed(() =>
      isSearching()
        ? Math.max(1, Math.ceil(totalElements() / service.pageSize()))
        : service.totalPages(),
    );

    return {
      users: computed(() => service.users()),
      loading: computed(() => service.loading()),
      tableRows: computed(() => service.tableRows()),
      tableLoading: computed(() => service.tableLoading()),
      currentPage: computed(() => service.currentPage()),
      pageSize: computed(() => service.pageSize()),
      filteredUsers,
      hasUsers: computed(() => filteredUsers().length > 0),
      totalPages,
      totalElements,
      pageRangeEnd: computed(() =>
        isSearching()
          ? Math.min(service.currentPage() * service.pageSize(), totalElements())
          : service.pageRangeEnd(),
      ),
      pageNumbers: computed(() =>
        isSearching()
          ? buildPageNumbers(totalPages(), service.currentPage())
          : service.pageNumbers(),
      ),
    };
  }),
  withMethods((store) => {
    const service = inject(UserRoleService);
    const toast = inject(ToastService);

    return {
      async load(): Promise<void> {
        try {
          await Promise.all([service.load(), service.loadTablePage()]);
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

      search(value: string): void {
        patchState(store, { searchQuery: value });
        service.currentPage.set(1);
      },

      filterByRole(value: string): void {
        patchState(store, { roleFilter: value });
        service.currentPage.set(1);
      },

      goToPage(page: number): void {
        if (store.searchQuery().trim()) {
          service.currentPage.set(page);
          return;
        }
        service.goToPage(page);
      },

      nextPage(): void {
        if (store.searchQuery().trim()) {
          const next = Math.min(service.currentPage() + 1, store.totalPages());
          if (next !== service.currentPage()) service.currentPage.set(next);
          return;
        }
        service.nextPage();
      },

      prevPage(): void {
        if (store.searchQuery().trim()) {
          const prev = Math.max(service.currentPage() - 1, 1);
          if (prev !== service.currentPage()) service.currentPage.set(prev);
          return;
        }
        service.prevPage();
      },

      setPageSize(size: number): void {
        if (store.searchQuery().trim()) {
          service.pageSize.set(size);
          service.currentPage.set(1);
          return;
        }
        service.setPageSize(size);
      },
    };
  }),
  withHooks({
    onInit() {
      const service = inject(UserRoleService);
      void service.loadIfNeeded();
      void service.loadTablePage();
    },
  }),
);
