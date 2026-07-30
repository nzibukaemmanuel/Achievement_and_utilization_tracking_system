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
import { PROJECT_TYPE_LABELS } from '@core/data/resource.data';
import type { Project } from '@core/types/project.types';

@Component({
  selector: 'auts-project-detail-modal',
  imports: [ButtonComponent],
  templateUrl: './project-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'modalClose.emit()',
  },
})
export class ProjectDetailModalComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  public readonly project = input.required<Project>();
  public readonly modalClose = output<void>();

  protected readonly bonusEligibleLabel = computed(() =>
    this.project().bonusEligibility === 'Internal Unapproved' ? 'No' : 'Yes',
  );
  protected readonly projectTypeLabel = computed(() => {
    const type = this.project().type;
    return type ? (PROJECT_TYPE_LABELS[type] ?? type) : '—';
  });

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const content = host.querySelector('[data-modal-content]');
    if (content?.contains(target)) return;
    this.modalClose.emit();
  }
}
