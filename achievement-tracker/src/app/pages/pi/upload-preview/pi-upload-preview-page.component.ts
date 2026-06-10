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

  protected readonly visibleColumns = computed((): TableColumn<PreviewRow>[] => {
    const all = this.store.tableColumns() as TableColumn<PreviewRow>[];

    if (this.store.type() !== 'pi-objectives') return all;

    const tplRef = this.businessValueTpl();
    if (!tplRef) return all;

    return all.map(
      (col): TableColumn<PreviewRow> =>
        col.header === 'Business Value'
          ? {
              kind: 'template',
              header: 'Business Value',
              splitHeader: true,
              templateRef: tplRef,
              cellClass: (row) => (this.isBvInvalid(row) ? 'bg-brandError-50' : ''),
            }
          : col,
    );
  });

  protected isBvInvalid(row: PreviewRow): boolean {
    const bv = Number(row['Business Value']);
    return Number.isNaN(bv) || bv < 1 || bv > 10;
  }
}
