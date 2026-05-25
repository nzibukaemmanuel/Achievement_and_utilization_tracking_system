import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '@shared/components/modal/modal.component';

export interface ProjectScoresInput {
  stakeholderSatisfaction: number;
  operationalStability: number;
  securityRating: number;
  sonarQube: number;
  aiUsage: number;
}

@Component({
  selector: 'auts-add-project-scores-modal',
  imports: [FormsModule, ModalComponent],
  templateUrl: './add-project-scores-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddProjectScoresModalComponent {
  public readonly confirmed = output<ProjectScoresInput>();
  public readonly cancelled = output<void>();

  protected readonly stakeholderSatisfaction = signal(20);
  protected readonly operationalStability = signal(20);
  protected readonly securityRating = signal(20);
  protected readonly sonarQube = signal(20);
  protected readonly aiUsage = signal(20);

  /** Strip trailing '%' and parse to a number; falls back to the previous value if invalid. */
  protected parseScore(raw: string): number {
    const n = Number(raw.replace('%', '').trim());
    return Number.isNaN(n) ? 0 : Math.min(100, Math.max(0, n));
  }

  protected onSave(): void {
    this.confirmed.emit({
      stakeholderSatisfaction: this.stakeholderSatisfaction(),
      operationalStability: this.operationalStability(),
      securityRating: this.securityRating(),
      sonarQube: this.sonarQube(),
      aiUsage: this.aiUsage(),
    });
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
