import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { EmployeeDetailModalComponent } from '@pages/resources/components/employee-detail-modal/employee-detail-modal.component';
import { EmployeesToolbarComponent } from '@pages/resources/components/employees-toolbar/employees-toolbar.component';
import { COUNTRY_FILTER_OPTIONS, POSITION_FILTER_OPTIONS } from '@core/data/resource.data';
import type { Employee } from '@core/types/employee.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableColumn } from '@core/types/table.types';

@Component({
  selector: 'auts-employees-tab',
  imports: [
    EmployeeDetailModalComponent,
    EmployeesToolbarComponent,
    EmptyStateComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
  ],
  templateUrl: './employees-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesTabComponent {
  protected readonly svc = inject(EmployeesService);
  protected readonly auditLogSvc = inject(AuditLogService);
  protected readonly projectsSvc = inject(ProjectsService);
  protected readonly positionFilterOptions = POSITION_FILTER_OPTIONS;
  protected readonly countryFilterOptions = COUNTRY_FILTER_OPTIONS;

  private readonly _nameCell = viewChild.required<TemplateRef<{ $implicit: Employee }>>('nameCell');

  protected readonly columns = computed((): TableColumn<Employee>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this._nameCell() },
    { kind: 'text', header: 'Position', cell: (e) => e.position?.name ?? 'N/A' },
    { kind: 'text', header: 'Country', cell: (e) => e.country ?? 'N/A' },
  ]);
}
