import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'auts-confirm-delete-modal',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './confirm-delete-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'cancel()',
  },
})
export class ConfirmDeleteModalComponent {
  public readonly message = input.required<string>();

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  public confirm(): void {
    this.confirmed.emit();
  }

  public cancel(): void {
    this.cancelled.emit();
  }
}
