import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { BadgeComponent } from '@shared/ui-kit/badge/badge.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { toLocalIsoDate } from '@helpers/date.utils';
import type { Employee, ProjectAssignment } from '@core/types/employee.types';

@Component({
  selector: 'auts-employee-detail-modal',
  imports: [BadgeComponent, ButtonComponent, TooltipComponent],
  templateUrl: './employee-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'modalClose.emit()',
  },
})
export class EmployeeDetailModalComponent {
  private readonly _elementRef = inject(ElementRef<HTMLElement>);

  public readonly employee = input.required<Employee>();
  public readonly loading = input<boolean>(false);
  public readonly modalClose = output<void>();

  protected readonly inactiveTooltip =
    'Inactive in RMS. Still counted in the bonus calculation for months up to the last month with Clock-IT hours.';

  /** Active assignments first; the sort is stable, so RMS order is kept inside each group. */
  protected readonly endedTooltip =
    'The end date has passed, but the assignment is still Active in RMS.';

  protected readonly assignments = computed(() =>
    [...this.employee().projectAssignments].sort(
      (a, b) => Number(b.status === 'Active') - Number(a.status === 'Active'),
    ),
  );

  /** An Active assignment whose end date is before today (ISO dates compare as text). */
  protected hasEnded(assignment: ProjectAssignment): boolean {
    return (
      assignment.status === 'Active' &&
      assignment.endDate !== '' &&
      assignment.endDate < toLocalIsoDate(new Date())
    );
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this._elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const content = host.querySelector('[data-modal-content]');
    if (content?.contains(target)) return;
    this.modalClose.emit();
  }
}
