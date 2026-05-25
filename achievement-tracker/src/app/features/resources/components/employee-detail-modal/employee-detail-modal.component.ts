import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Employee } from '@resources/types/employee.types';

@Component({
  selector: 'auts-employee-detail-modal',
  imports: [],
  templateUrl: './employee-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDetailModalComponent {
  public readonly employee = input.required<Employee>();
  public readonly modalClose = output<void>();
}
