import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import type { TableColumn } from '@core/types/table.types';
import type { UploadScoresType } from '@core/types/store.types';

type PreviewRow = Record<string, string> & { id: string };

@Component({
  selector: 'auts-upload-scores-preview-modal',
  imports: [
    CommonModule,
    IconComponent,
    ModalComponent,
    SpinnerComponent,
    ButtonComponent,
    TableComponent,
  ],
  templateUrl: './upload-scores-preview-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploadScoresPreviewModalComponent {
  public readonly type = input.required<UploadScoresType>();
  public readonly previewColumns = input<string[]>([]);
  public readonly previewRows = input<Record<string, string>[]>([]);
  public readonly parseError = input<string | null>(null);
  public readonly isSubmitting = input<boolean>(false);
  public readonly rowErrors = input<Record<number, string[]>>({});
  public readonly savedCount = input<number | null>(null);
  public readonly validRowCount = input<number | null>(null);

  public readonly fileSelected = output<File>();
  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();
  public readonly back = output<void>();
  public readonly submitValidRows = output<void>();
  public readonly dismissChoice = output<void>();

  protected readonly isDragOver = signal(false);
  protected readonly pendingFile = signal<File | null>(null);

  protected readonly step = computed<'upload' | 'preview'>(() =>
    this.previewRows().length > 0 || this.parseError() !== null ? 'preview' : 'upload',
  );

  protected readonly title = computed(() =>
    this.type() === 'project-scores' ? 'Project Scores' : 'PI Objective scores',
  );

  protected readonly rowErrorCount = computed(() => Object.keys(this.rowErrors()).length);

  protected readonly hasRowErrors = computed(() => this.rowErrorCount() > 0);

  protected readonly showChoiceBanner = computed(
    () => this.hasRowErrors() && this.savedCount() === null && this.validRowCount() !== null,
  );

  protected readonly submitDisabled = computed(
    () =>
      (this.step() === 'upload' && this.pendingFile() === null) ||
      this.parseError() !== null ||
      this.isSubmitting() ||
      this.hasRowErrors() ||
      this.savedCount() !== null,
  );

  protected readonly tableRows = computed((): PreviewRow[] =>
    this.previewRows().map((row, i) => ({ ...row, id: String(i) })),
  );

  protected readonly tableColumns = computed((): TableColumn<PreviewRow>[] =>
    this.previewColumns().map((col) => ({
      header: col,
      splitHeader: false,
      cell: (row: PreviewRow) => row[col] || '—',
    })),
  );

  protected readonly rowErrorConfigFn = computed(() => (row: PreviewRow): string[] | null => {
    const msgs = this.rowErrors()[Number(row.id)];
    return msgs?.length ? msgs : null;
  });

  protected readonly rowSuccessConfigFn = computed(
    () =>
      (row: PreviewRow): boolean =>
        this.hasRowErrors() && !this.rowErrors()[Number(row.id)]?.length,
  );

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  protected onDragLeave(): void {
    this.isDragOver.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    const file = event.dataTransfer?.files[0] ?? null;
    if (file) this.pendingFile.set(file);
  }

  protected onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file) this.pendingFile.set(file);
  }

  protected onConfirm(): void {
    if (this.step() === 'upload') {
      const file = this.pendingFile();
      if (file) this.fileSelected.emit(file);
    } else {
      this.confirmed.emit();
    }
  }
}
