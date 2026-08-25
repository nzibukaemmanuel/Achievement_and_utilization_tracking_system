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
import { RoleManagementActionsService } from '@core/services/role-management/role-management-actions.service';
import { type RoleAssignment } from '@core/types/role-management.types';
import type { UserRole } from '@core/types/user.types';
import {
  formatRoleLabel,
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

  protected readonly filteredData = computed(() => {
    const search = this.searchTerm().toLowerCase();
    const selectedRole = this.role();

    return this.store.tableRows().filter((item) => {
      const matchesSearch =
        !search ||
        item.userName.toLowerCase().includes(search) ||
        item.userEmail.toLowerCase().includes(search);
      const matchesRole = !selectedRole || item.role === selectedRole;
      return matchesSearch && matchesRole;
    });
  });

  protected readonly hasData = computed(() => this.filteredData().length > 0);

  protected readonly tableColumns = signal<TableColumn<RoleAssignment>[]>([]);
  protected readonly editingRoleItem = signal<RoleAssignment | null>(null);
  protected readonly roleAssignmentSelectedRole = signal('');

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
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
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
}
