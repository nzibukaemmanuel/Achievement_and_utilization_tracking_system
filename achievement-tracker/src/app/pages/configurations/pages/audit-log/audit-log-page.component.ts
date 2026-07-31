import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  effect,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { UserService } from '@core/services/user/user.service';
import type { AuditAction, AuditEntityType, EnrichedAuditEntry } from '@core/types/audit-log.types';
import type { TableColumn } from '@core/types/table.types';
import { UserRole } from '@core/types/user.types';
import {
  ACTION_LABELS,
  ACTION_OPTIONS,
  AUDIT_LOG_LOAD_SIZE,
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
export class AuditLogPageComponent implements OnInit {
  private readonly auditLogSvc = inject(AuditLogService);
  private readonly userService = inject(UserService);

  protected readonly loading = this.auditLogSvc.loading;

  /** Finance only audits Max Salary changes — every other entity type/screen surface stays out of their view. */
  protected readonly isFinance = computed(() => this.userService.role() === UserRole.Finance);

  protected readonly actorSearch = signal('');
  protected readonly actionFilter = signal(this.isFinance() ? 'APPROVE' : '');
  protected readonly entityTypeFilter = signal(this.isFinance() ? 'MAX_SALARY' : '');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);
  protected readonly currentPage = signal(1);
  protected readonly expandedId = signal<string | null>(null);

  protected readonly pageSize = PAGE_SIZE;
  /** Finance's action filter defaults to — and is restricted to — Approve, the only action relevant to Max Salary changes. */
  protected readonly actionOptions = computed(() =>
    this.isFinance() ? [{ value: 'APPROVE', label: ACTION_LABELS.APPROVE }] : ACTION_OPTIONS,
  );
  protected readonly entityTypeOptions = computed(() =>
    this.isFinance()
      ? [{ value: 'MAX_SALARY', label: ENTITY_TYPE_LABELS.MAX_SALARY }]
      : ENTITY_TYPE_OPTIONS,
  );

  private readonly actionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('actionCell');
  private readonly timestampCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('timestampCell');
  protected readonly diffPanelTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('diffPanel');

  protected readonly columns = computed((): TableColumn<EnrichedAuditEntry>[] => [
    { kind: 'template', header: 'Action', templateRef: this.actionCellTpl(), colWidth: 'w-1/6' },
    { kind: 'text', header: 'Entity', cell: (e) => e.entityTypeLabel, colWidth: 'w-1/6' },
    { kind: 'text', header: 'Performed By', cell: (e) => e.actorName, colWidth: 'w-1/4' },
    { kind: 'text', header: 'Role', cell: (e) => e.actorRoleLabel, colWidth: 'w-1/6' },
    {
      kind: 'template',
      header: 'TimeStamp',
      templateRef: this.timestampCellTpl(),
      colWidth: 'w-1/4',
    },
  ]);

  private readonly filteredEntries = computed(() => {
    const search = this.actorSearch().toLowerCase();
    const action = this.actionFilter() as AuditAction | '';
    const entityType = this.entityTypeFilter() as AuditEntityType | '';
    const from = this.fromDate();
    const to = this.toDate();
    const entries = this.isFinance()
      ? this.auditLogSvc.entries().filter((entry) => entry.entityType === 'MAX_SALARY')
      : this.auditLogSvc.entries();
    return entries.filter((entry) =>
      this.auditLogSvc.matchesFilters(entry, search, action, entityType, from, to),
    );
  });

  protected readonly totalItems = computed(() => this.filteredEntries().length);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / this.pageSize)),
  );
  protected readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.totalItems()),
  );
  protected readonly hasEntries = computed(() => this.filteredEntries().length > 0);

  protected readonly paginatedEntries = computed((): EnrichedAuditEntry[] => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredEntries()
      .slice(start, start + this.pageSize)
      .map((entry) => this.auditLogSvc.enrich(entry));
  });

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
      this.actorSearch();
      this.actionFilter();
      this.entityTypeFilter();
      this.fromDate();
      this.toDate();
      this.currentPage.set(1);
      this.expandedId.set(null);
    });
  }

  public ngOnInit(): void {
    void this.auditLogSvc.loadAuditLogs(0, AUDIT_LOG_LOAD_SIZE);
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
}
