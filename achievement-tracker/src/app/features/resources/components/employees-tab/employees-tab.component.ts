import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { EmployeeDetailModalComponent } from '@resources/components/employee-detail-modal/employee-detail-modal.component';
import { EmployeesToolbarComponent } from '@resources/components/employees-toolbar/employees-toolbar.component';
import { POSITION_FILTER_OPTIONS } from '@resources/data/employees.data';
import type { Employee } from '@resources/types/employee.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn } from '@shared/types/table.types';
import { getPageButtonClasses, usePagination } from '@shared/utils/pagination.utils';

@Component({
  selector: 'auts-employees-tab',
  imports: [
    EmployeeDetailModalComponent,
    EmployeesToolbarComponent,
    EmptyStateComponent,
    TableComponent,
  ],
  templateUrl: './employees-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesTabComponent {
  // Public inputs
  public readonly allEmployees = input.required<readonly Employee[]>();

  // Public outputs
  public readonly seniorityFilterChange = output<string>();

  // Protected fields
  protected readonly positionFilterOptions = POSITION_FILTER_OPTIONS;

  protected readonly searchQuery = signal('');
  protected readonly positionFilter = signal('');
  protected readonly selectedEmployee = signal<Employee | null>(null);

  // Backend handles position filtering; only search is done client-side
  protected readonly filteredEmployees = computed(() => {
    const searchQuery = this.searchQuery().toLowerCase();
    return this.allEmployees().filter(
      (employee) => !searchQuery || employee.name.toLowerCase().includes(searchQuery),
    );
  });

  protected readonly pagination = usePagination(this.filteredEmployees);

  protected readonly columns = computed((): TableColumn<Employee>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this.nameCell() },
    { kind: 'text', header: 'Position', cell: (e) => e.position },
    { kind: 'text', header: 'Billable', cell: (e) => (e.isBillable ? 'Yes' : 'No') },
  ]);

  // Private fields
  private readonly nameCell = viewChild.required<TemplateRef<{ $implicit: Employee }>>('nameCell');

  protected openEmployeeDetail(employee: Employee): void {
    this.selectedEmployee.set(employee);
  }

  protected closeEmployeeDetail(): void {
    this.selectedEmployee.set(null);
  }

  protected onSearch(searchValue: string): void {
    this.searchQuery.set(searchValue);
    this.pagination.reset();
  }

  protected onPositionFilter(filterValue: string): void {
    this.positionFilter.set(filterValue);
    this.pagination.reset();
    this.seniorityFilterChange.emit(filterValue);
  }

  protected navigateToPage(pageNumber: number | '...'): void {
    if (typeof pageNumber === 'number') {
      this.pagination.goTo(pageNumber);
    }
  }

  protected getPageButtonClasses(pageNumber: number): string {
    return getPageButtonClasses(this.pagination.currentPage(), pageNumber);
  }
}
