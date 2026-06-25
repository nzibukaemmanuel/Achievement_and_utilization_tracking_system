import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import type { Employee } from '@core/types/employee.types';

@Component({
  selector: 'auts-employee-detail-modal',
  imports: [ButtonComponent],
  templateUrl: './employee-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDetailModalComponent {
  public readonly employee = input.required<Employee>();
  public readonly modalClose = output<void>();

  protected onOverlayClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) return;
    this.modalClose.emit();
  }
}
