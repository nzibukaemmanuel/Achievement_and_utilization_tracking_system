import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { EmployeeDetailModalComponent } from '@resources/components/employee-detail-modal/employee-detail-modal.component';
import { EmployeesToolbarComponent } from '@resources/components/employees-toolbar/employees-toolbar.component';
import { POSITION_FILTER_OPTIONS } from '@resources/data/employees.data';
import type { Employee } from '@resources/types/employee.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn } from '@shared/types/table.types';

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
  protected readonly svc = inject(EmployeesService);
  protected readonly auditLogSvc = inject(AuditLogService);
  protected readonly positionFilterOptions = POSITION_FILTER_OPTIONS;

  private readonly nameCell = viewChild.required<TemplateRef<{ $implicit: Employee }>>('nameCell');

  protected readonly columns = computed((): TableColumn<Employee>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this.nameCell() },
    { kind: 'text', header: 'Position', cell: (e) => e.position },
    { kind: 'text', header: 'Billable', cell: (e) => (e.isBillable ? 'Yes' : 'No') },
  ]);
}
