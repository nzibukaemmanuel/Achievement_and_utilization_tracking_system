import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import type { IconName } from '@shared/components/icon/icon.component';

@Component({
  selector: 'auts-modal',
  imports: [ButtonComponent],
  templateUrl: './modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onCancel()',
  },
})
export class ModalComponent {
  public readonly title = input.required<string>();
  public readonly confirmLabel = input<string>('Save');
  public readonly cancelLabel = input<string>('Cancel');
  public readonly confirmIcon = input<IconName | ''>('');
  public readonly confirmDisabled = input<boolean>(false);

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  protected onConfirm(): void {
    this.confirmed.emit();
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
