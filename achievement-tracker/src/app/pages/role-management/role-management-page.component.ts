import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { TableComponent, type TableColumn } from '@shared/components/table/table.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { type RoleAssignment } from '@core/types/role-management.types';
import {
  formatRoleLabel,
  ROLE_MANAGEMENT_PAGE_SIZE,
  ROLE_OPTIONS,
  createRoleManagementColumns,
} from '@core/data/role-management.data';

@Component({
  selector: 'auts-role-management-page',
  imports: [
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    TableComponent,
    PaginationComponent,
    IconComponent,
    AddModalComponent,
  ],
  templateUrl: './role-management-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleManagementPageComponent implements AfterViewInit {
  @ViewChild('userCell', { static: false }) protected userCellTemplate!: TemplateRef<{
    $implicit: RoleAssignment;
  }>;
  @ViewChild('actionCell', { static: false }) protected actionCellTemplate!: TemplateRef<{
    $implicit: RoleAssignment;
  }>;

  protected readonly searchTerm = signal('');
  protected readonly role = signal('');
  protected readonly roleOptions = ROLE_OPTIONS;
  protected readonly formatRoleLabel = formatRoleLabel;
  protected readonly currentPage = signal(1);
  protected readonly pageSize = ROLE_MANAGEMENT_PAGE_SIZE;
  protected readonly totalItems = computed(() => this.filteredData().length);

  protected readonly allData = signal<readonly RoleAssignment[]>([]);
  protected lastEditedItem?: RoleAssignment | null = null;

  protected readonly filteredData = computed(() => {
    const search = this.searchTerm().toLowerCase();
    const selectedRole = this.role();

    return this.allData().filter((item) => {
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

  public ngAfterViewInit(): void {
    this.tableColumns.set(
      createRoleManagementColumns(this.userCellTemplate, this.actionCellTemplate),
    );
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

  protected onConfirmRoleChange(newRole: string): void {
    const currentItem = this.editingRoleItem();
    if (!currentItem) return;

    const updatedItem: RoleAssignment = {
      ...currentItem,
      role: newRole,
    };

    this.allData.update((items) =>
      items.map((item) => (item.id === currentItem.id ? updatedItem : item)),
    );
    this.lastEditedItem = updatedItem;
    this.onCloseRoleModal();
  }
}
