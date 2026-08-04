import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { UserService } from '@core/services/user/user.service';
import type {
  AuditAction,
  AuditEntityType,
  AuditLogPageInput,
  EnrichedAuditEntry,
} from '@core/types/audit-log.types';
import type { TableColumn } from '@core/types/table.types';
import { UserRole } from '@core/types/user.types';
import {
  ACTION_LABELS,
  ACTION_OPTIONS,
  ENTITY_TYPE_LABELS,
  ENTITY_TYPE_OPTIONS,
} from '@core/data/audit-log.data';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';

@Component({
  selector: 'auts-audit-log-page',
  imports: [
    PaginationComponent,
    SpinnerComponent,
    EmptyStateComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    IconComponent,
    DatePickerComponent,
    TableComponent,
  ],
  templateUrl: './audit-log-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLogPageComponent {
  private readonly _auditLogSvc = inject(AuditLogService);
  private readonly _userService = inject(UserService);

  protected readonly loading = this._auditLogSvc.loading;

  protected readonly isFinance = computed(() => this._userService.role() === UserRole.Finance);

  protected readonly actorSearch = signal('');
  protected readonly actionFilter = signal(this.isFinance() ? 'APPROVE' : '');
  protected readonly entityTypeFilter = signal(this.isFinance() ? 'MAX_SALARY' : '');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);
  protected readonly currentPage = signal(1);
  protected readonly expandedId = signal<string | null>(null);

  protected readonly pageSize = PAGE_SIZE;

  protected readonly actionOptions = computed(() =>
    this.isFinance() ? [{ value: 'APPROVE', label: ACTION_LABELS.APPROVE }] : ACTION_OPTIONS,
  );
  protected readonly entityTypeOptions = computed(() =>
    this.isFinance()
      ? [{ value: 'MAX_SALARY', label: ENTITY_TYPE_LABELS.MAX_SALARY }]
      : ENTITY_TYPE_OPTIONS,
  );

  private readonly _actionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('actionCell');
  private readonly _timestampCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('timestampCell');
  protected readonly diffPanelTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('diffPanel');

  protected readonly columns = computed((): TableColumn<EnrichedAuditEntry>[] => [
    { kind: 'template', header: 'Action', templateRef: this._actionCellTpl(), colWidth: 'w-1/6' },
    { kind: 'text', header: 'Entity', cell: (e) => e.entityTypeLabel, colWidth: 'w-1/6' },
    { kind: 'text', header: 'Performed By', cell: (e) => e.actorName, colWidth: 'w-1/4' },
    { kind: 'text', header: 'Role', cell: (e) => e.actorRoleLabel, colWidth: 'w-1/6' },
    {
      kind: 'template',
      header: 'TimeStamp',
      templateRef: this._timestampCellTpl(),
      colWidth: 'w-1/4',
    },
  ]);

  private readonly _filterKey = computed(() =>
    JSON.stringify({
      s: this.actorSearch(),
      a: this.actionFilter(),
      e: this.entityTypeFilter(),
      f: this.fromDate()?.toISOString() ?? null,
      t: this.toDate()?.toISOString() ?? null,
    }),
  );

  private readonly _queryInput = computed(
    (): AuditLogPageInput => ({
      search: this.actorSearch().trim() || null,
      action: (this.actionFilter() as AuditAction) || null,
      entityType: (this.entityTypeFilter() as AuditEntityType) || null,
      from: this._toIsoDate(this.fromDate()),
      to: this._toIsoDate(this.toDate()),
      page: {
        page: this.currentPage() - 1,
        pageSize: this.pageSize,
        sortBy: 'performedAt',
        sortDirection: 'DESC',
      },
    }),
  );

  protected readonly entries = computed((): EnrichedAuditEntry[] =>
    this._auditLogSvc.entries().map((entry) => this._auditLogSvc.enrich(entry)),
  );
  protected readonly totalItems = computed(() => this._auditLogSvc.meta()?.totalElements ?? 0);
  protected readonly totalPages = computed(() =>
    Math.max(1, this._auditLogSvc.meta()?.totalPages ?? 1),
  );
  protected readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.totalItems()),
  );
  protected readonly hasEntries = computed(() => this.entries().length > 0);

  protected readonly pageNumbers = computed((): (number | '...')[] => {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    if (current > 3) pages.push('...');
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
      pages.push(i);
    }
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  });

  constructor() {
    effect(() => {
      this._filterKey();
      untracked(() => {
        this.currentPage.set(1);
        this.expandedId.set(null);
      });
    });

    effect(() => {
      const input = this._queryInput();
      untracked(() => {
        void this._auditLogSvc.loadAuditLogs(input);
      });
    });
  }

  protected onPrevPage(): void {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  protected onNextPage(): void {
    if (this.currentPage() < this.totalPages()) this.currentPage.update((p) => p + 1);
  }

  protected onPageClick(page: number): void {
    this.currentPage.set(page);
  }

  protected toggleRow(id: string): void {
    this.expandedId.update((current) => (current === id ? null : id));
  }

  private _toIsoDate(d: Date | null): string | null {
    if (!d) return null;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
