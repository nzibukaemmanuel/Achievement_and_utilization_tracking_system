import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { ClockItToolbarComponent } from '@pages/resources/components/clock-it-toolbar/clock-it-toolbar.component';
import type { ClockItEntry } from '@core/types/clock-it.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableColumn } from '@core/types/table.types';

@Component({
  selector: 'auts-clock-it-tab',
  imports: [
    ClockItToolbarComponent,
    EmptyStateComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
  ],
  templateUrl: './clock-it-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClockItTabComponent {
  protected readonly svc = inject(ClockItService);
  protected readonly auditLogSvc = inject(AuditLogService);

  private readonly _nameCell =
    viewChild.required<TemplateRef<{ $implicit: ClockItEntry }>>('nameCell');

  protected readonly columns = computed((): TableColumn<ClockItEntry>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this._nameCell() },
    { kind: 'text', header: 'Project', cell: (e) => e.projectName },
    { kind: 'text', header: 'Clock Date', cell: (e) => e.period },
  ]);
}
