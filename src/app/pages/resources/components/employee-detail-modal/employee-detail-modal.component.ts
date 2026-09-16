import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import type { Employee } from '@core/types/employee.types';

@Component({
  selector: 'auts-employee-detail-modal',
  imports: [ButtonComponent],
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

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this._elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const content = host.querySelector('[data-modal-content]');
    if (content?.contains(target)) return;
    this.modalClose.emit();
  }
}
