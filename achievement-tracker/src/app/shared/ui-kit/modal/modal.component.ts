import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-modal',
  imports: [ButtonComponent],
  templateUrl: './modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onCancel()',
  },
})
export class ModalComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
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

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.onCancel();
  }
}
