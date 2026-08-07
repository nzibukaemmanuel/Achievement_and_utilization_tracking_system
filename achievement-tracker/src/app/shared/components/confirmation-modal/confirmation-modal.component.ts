import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent, ButtonVariant } from '@shared/ui-kit/button/button.component';
import { IconComponent, IconName } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-confirmation-modal',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './confirmation-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'cancel()',
    role: 'dialog',
    'aria-modal': 'true',
  },
})
export class ConfirmationModalComponent {
  private readonly _elementRef = inject(ElementRef<HTMLElement>);

  public readonly title = input.required<string>();
  public readonly message = input.required<string>();
  public readonly icon = input<IconName>('info');
  public readonly confirmLabel = input<string>('Confirm');
  public readonly cancelLabel = input<string>('Cancel');
  public readonly confirmVariant = input<ButtonVariant>('primary');

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  public confirm(): void {
    this.confirmed.emit();
  }

  public cancel(): void {
    this.cancelled.emit();
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this._elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.cancel();
  }
}
