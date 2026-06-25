import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { Project } from '@core/types/project.types';

@Component({
  selector: 'auts-project-detail-modal',
  imports: [ButtonComponent],
  templateUrl: './project-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDetailModalComponent {
  public readonly project = input.required<Project>();
  public readonly modalClose = output<void>();

  protected readonly bonusEligibleLabel = computed(() =>
    this.project().bonusEligibility === 'Internal Unapproved' ? 'No' : 'Yes',
  );

  protected onOverlayClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) return;
    this.modalClose.emit();
  }
}
