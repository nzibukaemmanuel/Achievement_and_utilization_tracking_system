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
import type {
  AuditAction,
  AuditEntityType,
  ParsedAuditLogEntry,
} from '@core/types/audit-log.types';
import type { FilterOption } from '@core/types/filter-option.types';
import type { TableColumn } from '@core/types/table.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';

const PAGE_SIZE = 10;
const LOAD_SIZE = 500;

type DiffField = { key: string; before: string; after: string };

export type EnrichedAuditEntry = ParsedAuditLogEntry & {
  badgeClass: string;
  actionLabel: string;
  entityTypeLabel: string;
  initials: string;
  actorName: string;
  actorEmail: string;
  formattedDate: string;
  diffFields: DiffField[];
  diffLabel: string;
  hasDiff: boolean;
};

const ACTION_LABELS: Record<AuditAction, string> = {
  CREATE: 'Create',
  UPDATE: 'Update',
  DELETE: 'Delete',
  APPROVE: 'Approve',
  COMPUTE: 'Compute',
  INGEST: 'Ingest',
  REVERT: 'Revert',
};

const ACTION_BADGE_STYLES: Record<AuditAction, string> = {
  CREATE: 'rounded-md text-sm bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
  UPDATE: 'rounded-md text-sm bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
  DELETE: 'rounded-lg text-xs bg-brandError-50 border-brandError-100 text-brandError-800',
  APPROVE: 'rounded-md text-sm bg-violet-50 border-violet-100 text-violet-800',
  COMPUTE: 'rounded-md text-sm bg-indigo-50 border-indigo-100 text-indigo-800',
  INGEST: 'rounded-md text-sm bg-brandWarning-50 border-brandWarning-100 text-brandWarning-800',
  REVERT: 'rounded-md text-sm bg-brandGray-50 border-brandGray-100 text-brandGray-800',
};

const ENTITY_TYPE_LABELS: Record<AuditEntityType, string> = {
  RESOURCE_SYNC: 'Resource Sync',
  CLOCKIT_SYNC: 'ClockIt Sync',
  PI_PERIOD: 'PI Period',
  PI_OBJECTIVE: 'PI Objective',
  PROJECT_METRIC_SCORE: 'Project Metric Score',
  PROJECT_TARGET_ACHIEVEMENT: 'Project Target Achievement',
  PERFORMANCE_METRIC: 'Performance Metric',
  METRIC_CONFIGURATION: 'Metric Configuration',
  SCORING_FRAMEWORK: 'Scoring Framework',
  USER: 'User',
};

export const ACTION_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Actions' },
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
  { value: 'APPROVE', label: 'Approve' },
  { value: 'COMPUTE', label: 'Compute' },
  { value: 'INGEST', label: 'Ingest' },
  { value: 'REVERT', label: 'Revert' },
];

export const ENTITY_TYPE_OPTIONS: FilterOption[] = [
  { value: '', label: 'All Entities' },
  ...Object.entries(ENTITY_TYPE_LABELS).map(([value, label]) => ({ value, label })),
];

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

  protected readonly loading = this.auditLogSvc.loading;

  protected readonly actorSearch = signal('');
  protected readonly actionFilter = signal('');
  protected readonly entityTypeFilter = signal('');
  protected readonly fromDate = signal<Date | null>(null);
  protected readonly toDate = signal<Date | null>(null);
  protected readonly currentPage = signal(1);
  protected readonly expandedId = signal<string | null>(null);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly actionOptions = ACTION_OPTIONS;
  protected readonly entityTypeOptions = ENTITY_TYPE_OPTIONS;

  private readonly actionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('actionCell');
  private readonly timestampCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('timestampCell');
  protected readonly diffPanelTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedAuditEntry }>>('diffPanel');

  protected readonly columns = computed((): TableColumn<EnrichedAuditEntry>[] => [
    { kind: 'template', header: 'Action', templateRef: this.actionCellTpl(), colWidth: 'w-1/6' },
    { kind: 'text', header: 'Entity', cell: (e) => e.entityTypeLabel, colWidth: 'w-1/4' },
    { kind: 'text', header: 'Performed By', cell: (e) => e.actorName, colWidth: 'w-1/3' },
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
    return this.auditLogSvc
      .entries()
      .filter((entry) => this.matchesFilters(entry, search, action, entityType, from, to));
  });

  private matchesFilters(
    entry: ParsedAuditLogEntry,
    search: string,
    action: AuditAction | '',
    entityType: AuditEntityType | '',
    from: Date | null,
    to: Date | null,
  ): boolean {
    if (search) {
      const name = entry.actor?.fullName?.toLowerCase() ?? '';
      const email = entry.actor?.email?.toLowerCase() ?? '';
      if (!name.includes(search) && !email.includes(search)) return false;
    }
    if (action && entry.action !== action) return false;
    if (entityType && entry.entityType !== entityType) return false;
    return this.matchesDateRange(entry.performedAt, from, to);
  }

  private matchesDateRange(performedAtIso: string, from: Date | null, to: Date | null): boolean {
    if (!from && !to) return true;
    const performedAt = new Date(performedAtIso);
    if (from && performedAt < from) return false;
    if (to) {
      const toEndOfDay = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999);
      if (performedAt > toEndOfDay) return false;
    }
    return true;
  }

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
      .map((entry) => this.enrich(entry));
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
    void this.auditLogSvc.loadAuditLogs(0, LOAD_SIZE);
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

  private enrich(entry: ParsedAuditLogEntry): EnrichedAuditEntry {
    const diffFields = entry.stateDiff
      ? Object.entries(entry.stateDiff).map(([key, field]) => ({
          key,
          before: this.formatValue(field.before),
          after: this.formatValue(field.after),
        }))
      : [];

    const count = diffFields.length;
    const pluralSuffix = count === 1 ? '' : 's';
    const diffLabel =
      count === 0
        ? 'No field changes recorded for this event.'
        : `${count} field${pluralSuffix} changed`;

    return {
      ...entry,
      badgeClass:
        ACTION_BADGE_STYLES[entry.action] ??
        'rounded-md text-sm bg-brandGray-50 border-brandGray-100 text-brandGray-800',
      actionLabel: ACTION_LABELS[entry.action] ?? entry.action,
      entityTypeLabel: ENTITY_TYPE_LABELS[entry.entityType] ?? entry.entityType,
      initials: this.toInitials(entry.actor?.fullName),
      actorName: entry.actor?.fullName ?? '—',
      actorEmail: entry.actor?.email ?? '',
      formattedDate: this.formatDate(entry.performedAt),
      diffFields,
      hasDiff: count > 0,
      diffLabel,
    };
  }

  private toInitials(fullName: string | null | undefined): string {
    if (!fullName) return '?';
    return fullName
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  private formatValue(v: unknown): string {
    if (v === null || v === undefined) return '—';
    if (Array.isArray(v)) return v.length === 0 ? '[ ]' : `[${(v as unknown[]).join(', ')}]`;
    if (typeof v === 'object') return JSON.stringify(v);
    return `${v as string | number | boolean | bigint}`;
  }

  private formatDate(isoDate: string): string {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(isoDate));
  }
}
