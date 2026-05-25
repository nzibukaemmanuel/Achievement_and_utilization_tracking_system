import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Project } from '@resources/types/project.types';

@Component({
  selector: 'auts-project-detail-modal',
  imports: [],
  templateUrl: './project-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDetailModalComponent {
  public readonly project = input.required<Project>();
  public readonly modalClose = output<void>();

  protected readonly bonusEligibleLabel = computed(() =>
    this.project().bonusEligibility === 'Internal Unapproved' ? 'No' : 'Yes',
  );
}
