import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { FormRendererComponent } from '@shared/components/form-renderer/form-renderer.component';
import type { Question } from '@core/types/form-template.types';

@Component({
  selector: 'auts-template-preview-modal',
  imports: [ButtonComponent, SpinnerComponent, FormRendererComponent],
  templateUrl: './template-preview-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onClose()',
  },
})
export class TemplatePreviewModalComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  public readonly title = input.required<string>();
  public readonly questions = input.required<readonly Question[]>();
  public readonly loading = input<boolean>(false);

  public readonly closed = output<void>();

  protected onClose(): void {
    this.closed.emit();
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.onClose();
  }
}
