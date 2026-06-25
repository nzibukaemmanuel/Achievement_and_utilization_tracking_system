import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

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
  public readonly action = input<string>('delete');

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  public confirm(): void {
    this.confirmed.emit();
  }

  public cancel(): void {
    this.cancelled.emit();
  }

  protected onOverlayClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) return;
    this.cancel();
  }
}
