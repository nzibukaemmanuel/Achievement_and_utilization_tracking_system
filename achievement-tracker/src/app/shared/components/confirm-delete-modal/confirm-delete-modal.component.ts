import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-confirm-delete-modal',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './confirm-delete-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'cancel()',
  },
})
export class ConfirmDeleteModalComponent {
  private readonly _elementRef = inject(ElementRef<HTMLElement>);
  public readonly message = input.required<string>();
  public readonly action = input<string>('delete');
  public readonly loading = input<boolean>(false);

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  public confirm(): void {
    if (this.loading()) return;
    this.confirmed.emit();
  }

  public cancel(): void {
    if (this.loading()) return;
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
