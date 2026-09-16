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

  private readonly businessValueTpl =
    viewChild<TemplateRef<{ $implicit: PreviewRow }>>('businessValueTpl');

  private readonly objectiveScoreTpl =
    viewChild<TemplateRef<{ $implicit: PreviewRow }>>('objectiveScoreTpl');

  protected readonly visibleColumns = computed((): TableColumn<PreviewRow>[] => {
    const all = this.store.tableColumns() as TableColumn<PreviewRow>[];

    if (this.store.type() !== 'pi-objectives') return all;

    const bvTplRef = this.businessValueTpl();
    const osTplRef = this.objectiveScoreTpl();
    if (!bvTplRef || !osTplRef) return all;

    return all.map((col): TableColumn<PreviewRow> => {
      if (col.header === 'Business Value Rank') {
        return {
          kind: 'template',
          header: 'Business Value Rank',
          splitHeader: true,
          templateRef: bvTplRef,
          cellClass: (row) => (this.isBvInvalid(row) ? 'bg-brandError-50' : ''),
        };
      }
      if (col.header === 'Objective Score') {
        return {
          kind: 'template',
          header: 'Objective Score',
          splitHeader: true,
          templateRef: osTplRef,
          cellClass: (row) => (this.isOsInvalid(row) ? 'bg-brandError-50' : ''),
        };
      }
      return col;
    });
  });

  protected isBvInvalid(row: PreviewRow): boolean {
    const bv = Number(row['Business Value Rank']);
    return Number.isNaN(bv) || bv < 1 || bv > 10;
  }

  protected isOsInvalid(row: PreviewRow): boolean {
    const osRaw = row['Objective Score'];
    if (!osRaw) return false;
    const os = Number(osRaw);
    return Number.isNaN(os) || os < 0 || os > 100;
  }
}
