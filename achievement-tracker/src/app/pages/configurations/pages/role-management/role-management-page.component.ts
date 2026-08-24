import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  signal,
  TemplateRef,
  viewChild,
  inject,
} from '@angular/core';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { TableComponent, type TableColumn } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { RoleManagementActionsService } from '@core/services/role-management/role-management-actions.service';
import { type RoleAssignment } from '@core/types/role-management.types';
import type { UserRole } from '@core/types/user.types';
import {
  formatRoleLabel,
  ROLE_MANAGEMENT_PAGE_SIZE,
  ROLE_OPTIONS,
  createRoleManagementColumns,
} from '@core/data/role-management.data';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { RoleManagementStore } from '@store/role-management.store';
import { createDuplicateEmailValidator } from '@helpers/email.validators';

@Component({
  selector: 'auts-role-management-page',
  imports: [
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    TableComponent,
    PaginationComponent,
    ButtonComponent,
    AddModalComponent,
    SpinnerComponent,
    ConfirmDeleteModalComponent,
  ],
  providers: [RoleManagementStore],
  templateUrl: './role-management-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleManagementPageComponent {
  protected readonly userCellTemplate =
    viewChild.required<TemplateRef<{ $implicit: RoleAssignment }>>('userCell');
  protected readonly actionCellTemplate =
    viewChild.required<TemplateRef<{ $implicit: RoleAssignment }>>('actionCell');

  protected readonly store = inject(RoleManagementStore);
  protected readonly roleManagementActions = inject(RoleManagementActionsService);

  protected readonly searchTerm = signal('');
  protected readonly role = signal('');
  protected readonly roleOptions = ROLE_OPTIONS;
  protected readonly addUserRoleOptions = ROLE_OPTIONS.filter((o) => o.value !== '');
  protected readonly formatRoleLabel = formatRoleLabel;
  protected readonly currentPage = signal(1);
  protected readonly pageSize = ROLE_MANAGEMENT_PAGE_SIZE;
  protected readonly totalItems = computed(() => this.filteredData().length);

  protected readonly filteredData = computed(() => {
    const search = this.searchTerm().toLowerCase();
    const selectedRole = this.role();

    return this.store.users().filter((item) => {
      const matchesSearch =
        !search ||
        item.userName.toLowerCase().includes(search) ||
        item.userEmail.toLowerCase().includes(search);
      const matchesRole = !selectedRole || item.role === selectedRole;
      return matchesSearch && matchesRole;
    });
  });

  protected readonly paginatedData = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredData().slice(start, start + this.pageSize);
  });

  protected readonly pageNumbers = computed(() => {
    const totalPages = Math.ceil(this.filteredData().length / this.pageSize);
    const pages: (number | '...')[] = [];
    for (let i = 1; i <= Math.min(totalPages, 5); i++) {
      pages.push(i);
    }
    if (totalPages > 5) pages.push('...');
    if (totalPages > 5) pages.push(totalPages);
    return pages;
  });

  protected readonly totalPages = computed(() =>
    Math.ceil(this.filteredData().length / this.pageSize),
  );
  protected readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.filteredData().length),
  );
  protected readonly hasData = computed(() => this.paginatedData().length > 0);

  protected readonly tableColumns = signal<TableColumn<RoleAssignment>[]>([]);
  protected readonly editingRoleItem = signal<RoleAssignment | null>(null);
  protected readonly roleAssignmentSelectedRole = signal('');
  protected readonly pendingDeleteItem = signal<RoleAssignment | null>(null);
  protected readonly deletingRole = signal(false);

  protected readonly duplicateEmailValidator = computed(() =>
    createDuplicateEmailValidator(this.store.users().map((u) => u.userEmail)),
  );
  protected lastEditedItem: RoleAssignment | null = null;

  constructor() {
    effect(() => {
      this.tableColumns.set(
        createRoleManagementColumns(this.userCellTemplate(), this.actionCellTemplate()),
      );
    });

    effect(() => {
      this.role();
      this.currentPage.set(1);
    });
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  protected onPrevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((p) => p - 1);
    }
  }

  protected onNextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((p) => p + 1);
    }
  }

  protected onPageClick(page: number | '...'): void {
    if (page !== '...') {
      this.currentPage.set(page);
    }
  }

  protected onEditRole(item: RoleAssignment): void {
    this.roleAssignmentSelectedRole.set('');
    this.editingRoleItem.set(item);
    this.lastEditedItem = item;
  }

  protected onCloseRoleModal(): void {
    this.editingRoleItem.set(null);
    this.roleAssignmentSelectedRole.set('');
  }

  protected async onConfirmRoleChange(newRole: string): Promise<void> {
    const currentItem = this.editingRoleItem();
    if (!currentItem || !newRole) return;
    await this.store.updateRole(currentItem.id, newRole as UserRole);
    this.onCloseRoleModal();
  }

  protected onCloseAddUserModal(): void {
    this.roleAssignmentSelectedRole.set('');
    this.roleManagementActions.close();
  }

  protected async onConfirmAddUser(email: string): Promise<void> {
    const role = this.roleAssignmentSelectedRole() as UserRole;
    await this.store.addUser(email, role);
    this.onCloseAddUserModal();
  }

  protected onDeleteRole(item: RoleAssignment): void {
    this.pendingDeleteItem.set(item);
  }

  protected onCancelDeleteRole(): void {
    this.pendingDeleteItem.set(null);
  }

  protected async onConfirmDeleteRole(): Promise<void> {
    const item = this.pendingDeleteItem();
    if (!item) return;
    this.deletingRole.set(true);
    await this.store.removeRole(item.id);
    this.deletingRole.set(false);
    this.pendingDeleteItem.set(null);
  }
}
