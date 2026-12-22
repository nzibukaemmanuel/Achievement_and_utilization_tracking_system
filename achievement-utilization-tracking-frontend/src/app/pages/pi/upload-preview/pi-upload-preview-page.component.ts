import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { PiUploadPreviewStore } from '@store/pi-upload-preview.store';
import type { TableColumn } from '@core/types/table.types';
import { normalizeObjectiveScore, parseObjectiveScore } from '@helpers/objective-score.utils';

type PreviewRow = Record<string, string> & { id: string };

@Component({
  selector: 'auts-pi-upload-preview-page',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    IconComponent,
    ModalComponent,
    SpinnerComponent,
    TableComponent,
    TooltipComponent,
    DatePipe,
  ],
  providers: [PiUploadPreviewStore],
  templateUrl: './pi-upload-preview-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiUploadPreviewPageComponent {
  protected readonly store = inject(PiUploadPreviewStore);

  private readonly _editCellTpl = viewChild<TemplateRef<{ $implicit: PreviewRow }>>('editCellTpl');

  protected readonly visibleColumns = computed((): TableColumn<PreviewRow>[] => {
    const all = this.store.tableColumns() as TableColumn<PreviewRow>[];
    const templateRef = this._editCellTpl();
    if (!templateRef || !this.store.isEditing()) return all;

    const editable = this.store.editableColumns();
    return all.map((col): TableColumn<PreviewRow> => {
      if (!editable.includes(col.header)) return col;
      return {
        kind: 'template',
        header: col.header,
        splitHeader: col.header.includes(' '),
        templateRef,
        context: { column: col.header },
        cellClass: (row) => (this.cellError(row, col.header) ? 'bg-brandError-50' : ''),
      };
    });
  });

  protected cellError(row: PreviewRow, column: string): string | null {
    if (this.store.type() !== 'pi-objectives') return null;
    if (column === 'Business Value Rank' && this.isBvInvalid(row)) {
      return 'Business Value Rank must be between 1 and 10';
    }
    if (column === 'Objective Score' && this.isOsInvalid(row)) {
      return 'Objective Score must be a number between 0 and 100';
    }
    return null;
  }

  protected onCellInput(row: PreviewRow, column: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    // The store drops a "%" from the score; show that here too, as the stored value may not change.
    if (column === 'Objective Score') input.value = normalizeObjectiveScore(input.value);
    this.store.editCell(row.id, column, input.value);
  }

  protected isBvInvalid(row: PreviewRow): boolean {
    const bv = Number(row['Business Value Rank']);
    return Number.isNaN(bv) || bv < 1 || bv > 10;
  }

  protected isOsInvalid(row: PreviewRow): boolean {
    const osRaw = row['Objective Score'];
    if (!osRaw) return false;
    const os = parseObjectiveScore(osRaw);
    return Number.isNaN(os) || os < 0 || os > 100;
  }
}
