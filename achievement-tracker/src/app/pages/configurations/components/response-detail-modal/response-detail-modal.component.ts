import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { BadgeComponent } from '@shared/ui-kit/badge/badge.component';
import { FormRendererComponent } from '@shared/components/form-renderer/form-renderer.component';
import type { Question } from '@core/types/form-template.types';
import type { AnswerInput } from '@core/types/form-response.types';
import { formatDateLong } from '@helpers/date.utils';

@Component({
  selector: 'auts-response-detail-modal',
  imports: [ButtonComponent, SpinnerComponent, BadgeComponent, FormRendererComponent],
  templateUrl: './response-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onClose()',
  },
})
export class ResponseDetailModalComponent {
  private readonly _elementRef = inject(ElementRef<HTMLElement>);

  public readonly stakeholderName = input.required<string>();
  public readonly projectName = input.required<string>();
  public readonly piPeriodCode = input.required<string>();
  public readonly submittedAt = input<string | null>(null);
  public readonly overallScore = input<number | null>(null);
  public readonly questions = input.required<readonly Question[]>();
  public readonly answers = input.required<readonly AnswerInput[]>();
  public readonly loading = input<boolean>(false);

  public readonly closed = output<void>();

  protected readonly formattedSubmittedAt = computed(() => {
    const iso = this.submittedAt();
    return iso ? formatDateLong(iso) : '—';
  });

  protected readonly formattedScore = computed(() => {
    const score = this.overallScore();
    return score != null ? score.toFixed(2) : '—';
  });

  protected onClose(): void {
    this.closed.emit();
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this._elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.onClose();
  }
}
