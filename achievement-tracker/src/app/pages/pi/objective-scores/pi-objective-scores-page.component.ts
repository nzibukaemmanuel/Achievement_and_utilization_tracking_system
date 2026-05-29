import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from '@core/services/pi/pi.service';

type ObjectiveScoreRow = {
  id: string;
  objectiveScore: string;
  businessValue: string;
};

const createRow = (id: string): ObjectiveScoreRow => ({
  id,
  objectiveScore: '',
  businessValue: '',
});

@Component({
  selector: 'auts-pi-objective-scores-page',
  imports: [BreadcrumbComponent, ButtonComponent, IconComponent, ConfirmDeleteModalComponent],
  templateUrl: './pi-objective-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiObjectiveScoresPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly piService = inject(PiService);

  protected readonly piId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly projectId = this.route.snapshot.queryParamMap.get('projectId');

  protected readonly breadcrumbItems = computed(() => [
    { label: this.piId || 'Program Increments', routerLink: '/pi' },
    { label: 'PI Objective Scores' },
  ]);
  protected readonly rows = signal<ObjectiveScoreRow[]>([createRow('row-1')]);
  protected readonly pendingDeleteRowId = signal<string | null>(null);

  private nextRowId = 2;

  protected addRow(): void {
    this.rows.update((rows) => [...rows, createRow(`row-${this.nextRowId++}`)]);
  }

  protected requestDeleteRow(rowId: string): void {
    this.pendingDeleteRowId.set(rowId);
  }

  protected confirmDeleteRow(): void {
    const rowId = this.pendingDeleteRowId();
    if (!rowId) return;

    this.removeRow(rowId);
    this.toast.success('Row deleted successfully');
    this.pendingDeleteRowId.set(null);
  }

  protected cancelDeleteRow(): void {
    this.pendingDeleteRowId.set(null);
  }

  protected removeRow(rowId: string): void {
    this.rows.update((rows) => rows.filter((row) => row.id !== rowId));
  }

  protected updateRow(
    rowId: string,
    field: keyof Pick<ObjectiveScoreRow, 'objectiveScore' | 'businessValue'>,
    value: string,
  ): void {
    this.rows.update((rows) =>
      rows.map((row) =>
        row.id === rowId
          ? { ...row, [field]: field === 'objectiveScore' ? this.normalizePercent(value) : value }
          : row,
      ),
    );
  }

  protected onScoreInput(
    rowId: string,
    field: keyof Pick<ObjectiveScoreRow, 'objectiveScore' | 'businessValue'>,
    event: Event,
  ): void {
    const target = event.target as HTMLInputElement | null;
    this.updateRow(rowId, field, target?.value ?? '');
  }

  protected async save(): Promise<void> {
    const projectId = this.projectId;
    if (!projectId) {
      this.toast.error('No project selected.');
      return;
    }

    const objectives = this.rows().map((row) => {
      const businessValue = Number(row.businessValue);
      const achievementScore = Number(row.objectiveScore.replace('%', ''));
      return {
        businessValue: isNaN(businessValue) ? 0 : businessValue,
        achievementScore: isNaN(achievementScore) ? 0 : achievementScore,
      };
    });

    try {
      await this.piService.submitProjectPiObjectiveScores(projectId, this.piId, objectives);
      this.toast.success('Objective scores saved successfully.');
      void this.router.navigate(['/pi', this.piId]);
    } catch {
      this.toast.error('Failed to save objective scores.');
    }
  }

  private normalizePercent(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed === '') return '';

    const numeric = Number(trimmed.replace('%', ''));
    if (Number.isNaN(numeric)) return trimmed;

    return `${Math.min(100, Math.max(0, numeric))}%`;
  }
}
