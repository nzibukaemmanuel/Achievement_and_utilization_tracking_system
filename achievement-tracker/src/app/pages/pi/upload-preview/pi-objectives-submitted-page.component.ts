import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import type { TableColumn } from '@core/types/table.types';

type SubmittedRow = Record<string, string> & { id: string };

@Component({
  selector: 'auts-pi-objectives-submitted-page',
  imports: [BreadcrumbComponent, ButtonComponent, TableComponent],
  templateUrl: './pi-objectives-submitted-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiObjectivesSubmittedPageComponent {
  protected readonly state = inject(UploadPreviewStateService);
  private readonly router = inject(Router);

  protected readonly tableRows = computed((): SubmittedRow[] =>
    this.state.submittedRows().map((row, i) => ({ ...row, id: String(i) })),
  );

  protected readonly tableColumns = computed((): TableColumn<SubmittedRow>[] =>
    this.state.submittedColumns().map((col) => ({
      header: col,
      splitHeader: col.includes(' '),
      cell: (row: SubmittedRow) => row[col] ?? '—',
    })),
  );

  protected reUpload(): void {
    void this.router.navigate(['/pi', this.state.submittedPiId()], {
      queryParams: { openUpload: 'pi-objectives' },
    });
  }
}
