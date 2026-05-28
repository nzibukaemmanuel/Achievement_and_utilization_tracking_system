import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ToastService } from '@core/services/toast/toast.service';

type ObjectiveScoreRow = {
  id: string;
  objectiveScore: string;
  businessValue: string;
};

const createRow = (id: string): ObjectiveScoreRow => ({
  id,
  objectiveScore: '20%',
  businessValue: '20%',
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

  protected readonly piId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly breadcrumbItems = computed(() => [
    { label: this.piId || 'Program Increments', routerLink: '/pi' },
    { label: 'PI Objective Scores' },
  ]);
  protected readonly rows = signal<ObjectiveScoreRow[]>([
    createRow('row-1'),
    createRow('row-2'),
    createRow('row-3'),
    createRow('row-4'),
  ]);
  protected readonly pendingDeleteRowId = signal<string | null>(null);

  private nextRowId = 5;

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
        row.id === rowId ? { ...row, [field]: this.normalizePercent(value) } : row,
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

  protected save(): void {
    void this.router.navigate(['/pi', this.piId]);
  }

  private normalizePercent(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed === '') return '';

    const numeric = Number(trimmed.replace('%', ''));
    if (Number.isNaN(numeric)) return trimmed;

    return `${Math.min(100, Math.max(0, numeric))}%`;
  }
}
