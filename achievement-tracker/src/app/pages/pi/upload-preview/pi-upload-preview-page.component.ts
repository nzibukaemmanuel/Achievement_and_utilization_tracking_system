import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  TemplateRef,
  computed,
  inject,
  signal,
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

  protected readonly showManageColumns = signal(false);
  protected readonly manageColumnsPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  protected readonly draftColumns = signal<string[]>([]);
  protected readonly appliedColumns = signal<string[]>([]);

  protected readonly allColumnNames = computed(() =>
    this.store.tableColumns().map((col) => col.header),
  );

  protected readonly isAllColumnsSelected = computed(
    () =>
      this.draftColumns().length > 0 && this.draftColumns().length === this.allColumnNames().length,
  );

  protected readonly selectedColumnCount = computed(() => this.draftColumns().length);

  protected readonly visibleColumns = computed((): TableColumn<PreviewRow>[] => {
    const applied = this.appliedColumns();
    const all = this.store.tableColumns() as TableColumn<PreviewRow>[];
    const cols = applied.length === 0 ? all : all.filter((col) => applied.includes(col.header));

    if (this.store.type() !== 'pi-objectives') return cols;

    const tplRef = this.businessValueTpl();
    if (!tplRef) return cols;

    return cols.map(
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

  protected toggleManageColumns(event: Event): void {
    event.stopPropagation();
    if (!this.showManageColumns()) {
      const btn = event.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      this.manageColumnsPosition.set({ top: rect.bottom + 4, left: rect.right - 256 });
      const applied = this.appliedColumns();
      const all = this.allColumnNames();
      this.draftColumns.set(applied.length > 0 ? [...applied] : [...all]);
    }
    this.showManageColumns.update((v) => !v);
  }

  protected toggleAllColumns(): void {
    this.draftColumns.set(this.isAllColumnsSelected() ? [] : [...this.allColumnNames()]);
  }

  protected toggleDraftColumn(col: string): void {
    this.draftColumns.update((d) => (d.includes(col) ? d.filter((c) => c !== col) : [...d, col]));
  }

  protected clearColumns(): void {
    this.draftColumns.set([]);
  }

  protected applyColumns(): void {
    this.appliedColumns.set([...this.draftColumns()]);
    this.showManageColumns.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected closeDropdowns(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-manage-columns]')) return;
    this.showManageColumns.set(false);
  }
}
