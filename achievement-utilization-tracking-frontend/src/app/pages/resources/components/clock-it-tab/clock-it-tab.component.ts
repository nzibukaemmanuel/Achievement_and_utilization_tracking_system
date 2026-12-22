import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { ClockItToolbarComponent } from '@pages/resources/components/clock-it-toolbar/clock-it-toolbar.component';
import { ClockItUnmatchedComponent } from '@pages/resources/components/clock-it-unmatched/clock-it-unmatched.component';
import type { ClockItEntry } from '@core/types/clock-it.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import type { TabItem } from '@core/types/tab-nav.types';
import { TableColumn } from '@core/types/table.types';
import { describeClockItSync } from '@helpers/clock-it-sync.utils';

export type ClockItSubTab = 'entries' | 'unmatched';

@Component({
  selector: 'auts-clock-it-tab',
  imports: [
    ClockItToolbarComponent,
    ClockItUnmatchedComponent,
    EmptyStateComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
    TabNavComponent,
  ],
  templateUrl: './clock-it-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClockItTabComponent {
  protected readonly svc = inject(ClockItService);
  protected readonly auditLogSvc = inject(AuditLogService);

  protected readonly subTabs: TabItem[] = [
    { label: 'Entries', value: 'entries' },
    { label: 'Unmatched Entries', value: 'unmatched' },
  ];
  protected readonly activeSubTab = signal<ClockItSubTab>('entries');

  protected onSubTabSelect(value: string): void {
    this.activeSubTab.set(value === 'unmatched' ? 'unmatched' : 'entries');
  }

  private readonly _nameCell =
    viewChild.required<TemplateRef<{ $implicit: ClockItEntry }>>('nameCell');

  /** How the latest sync ended, for the Last Synced section; null when no outcome was recorded. */
  protected readonly syncStatus = computed(() =>
    describeClockItSync(this.auditLogSvc.syncState().clockItSyncSummary),
  );

  protected readonly columns = computed((): TableColumn<ClockItEntry>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this._nameCell() },
    { kind: 'text', header: 'Project', cell: (e) => e.projectName },
    { kind: 'text', header: 'Clock Date', cell: (e) => e.period },
  ]);
}
