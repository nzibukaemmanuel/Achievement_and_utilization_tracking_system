import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { HasRoleDirective } from '@core/directives/has-role.directive';
import { BonusPeriodDetailStore } from '@store/bonus-period-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_STAFFING, hasRole } from '@helpers/permissions';
import {
  BONUS_PERIOD_DETAIL_TABS,
  BONUS_PERIOD_STATUS_BADGE_CLASSES,
  BONUS_PERIOD_STATUS_LABELS,
  DEFAULT_BONUS_PERIOD_STATUS_BADGE_CLASSES,
} from '@core/data/bonus-period.data';
import { ACTION_BADGE_STYLES, ACTION_LABELS } from '@core/data/audit-log.data';
import type { TabItem } from '@core/types/tab-nav.types';
import type { BonusPeriodDetailTab } from '@core/types/store.types';
import type {
  BonusCapOverrideEntry,
  BonusPeriodProjectScore,
} from '@core/types/bonus-period.types';
import type { TableColumn } from '@core/types/table.types';
import type { AuditLogEntry } from '@core/types/audit-log.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { formatDateLong, formatMonthYear, shortMonth } from '@helpers/date.utils';

type HistoryDiffRow = { id: string; fullName: string; oldValue: string; newValue: string };

/** Shared Tailwind classes for the old/new value badges in the history diff table — only the color palette differs between them. */
function diffBadgeClasses(tone: 'error' | 'success'): string {
  const palette =
    tone === 'error'
      ? 'border-brandError-100 bg-brandError-50 text-brandError-700'
      : 'border-brandSuccess-100 bg-brandSuccess-50 text-brandSuccess-700';
  return `inline-flex items-center rounded-md border px-2.5 py-0.5 font-inter text-xs ${palette}`;
}

/** Common shape for both the Cap Override and Finance Entry history tables — lets both share one set of cell templates and columns. */
type EnrichedHistoryEntry = AuditLogEntry & {
  rows: HistoryDiffRow[];
  actionLabel: string;
  badgeClass: string;
  formattedDate: string;
  isCompute: boolean;
  recordsComputed: number | null;
  rowsLabel: string;
  oldValueLabel: string;
  newValueLabel: string;
};

@Component({
  selector: 'auts-bonus-period-detail',
  imports: [
    NgTemplateOutlet,
    BreadcrumbComponent,
    SearchBarComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
    TabNavComponent,
    ButtonComponent,
    AddModalComponent,
    TooltipComponent,
    HasRoleDirective,
  ],
  providers: [BonusPeriodDetailStore, ProjectsService],
  templateUrl: './bonus-period-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
})
export class BonusPeriodDetailComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _userService = inject(UserService);
  protected readonly store = inject(BonusPeriodDetailStore);
  protected readonly pageSize = PAGE_SIZE;
  protected readonly canAddProjectRoles = ADMIN_AND_STAFFING;

  /** Tabs filtered by role — e.g. Finance Entry History is hidden from the Staffing Team. */
  protected readonly tabs = computed<TabItem[]>(() =>
    BONUS_PERIOD_DETAIL_TABS.map((tab) => ({
      value: tab.value,
      label: tab.label,
      visible: hasRole(this._userService.role(), tab.allowedRoles),
    })),
  );

  protected canViewTab(tab: BonusPeriodDetailTab): boolean {
    const tabConfig = BONUS_PERIOD_DETAIL_TABS.find((t) => t.value === tab);
    return !tabConfig || hasRole(this._userService.role(), tabConfig.allowedRoles);
  }

  protected readonly expandedHistoryId = signal<string | null>(null);

  private readonly _historyActionCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedHistoryEntry }>>('historyActionCell');
  private readonly _historyTimestampCellTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedHistoryEntry }>>('historyTimestampCell');
  protected readonly historyDiffPanelTpl =
    viewChild.required<TemplateRef<{ $implicit: EnrichedHistoryEntry }>>('historyDiffPanel');

  protected readonly statusLabel = computed(() => {
    const status = this.store.bonusPeriod()?.status;
    return status ? (BONUS_PERIOD_STATUS_LABELS[status] ?? status) : '';
  });

  protected readonly statusBadgeClass = computed(
    () =>
      BONUS_PERIOD_STATUS_BADGE_CLASSES[this.store.bonusPeriod()?.status ?? ''] ??
      DEFAULT_BONUS_PERIOD_STATUS_BADGE_CLASSES,
  );

  protected readonly addProjectBlocked = computed(() => {
    const status = this.store.bonusPeriod()?.status;
    return status === 'FINANCE_REVIEW' || status === 'FINALIZED' || status === 'CLOSED';
  });

  protected readonly addProjectTooltip =
    'Not available once a Utilization Period is in Finance Review, finalized, or closed';

  protected readonly bonusPeriodRange = computed(() => {
    const bp = this.store.bonusPeriod();
    if (!bp) return '—';
    const start = shortMonth(bp.startDate);
    return bp.endDate ? `${start} - ${shortMonth(bp.endDate)}` : start;
  });

  protected readonly createdAtLabel = computed(() => {
    const createdAt = this.store.bonusPeriod()?.createdAt;
    return createdAt ? formatMonthYear(createdAt) : '—';
  });

  protected readonly piPeriodLabel = computed(() => {
    const piPeriod = this.store.bonusPeriod()?.piPeriod;
    if (!piPeriod) return '—';
    const start = shortMonth(piPeriod.startDate);
    const range = piPeriod.endDate ? `${start} - ${shortMonth(piPeriod.endDate)}` : start;
    return `${piPeriod.code} (${range})`;
  });

  /** Drives the summary card's info rows so the four near-identical icon/label/value rows render from one @for instead of duplicated markup. */
  protected readonly summaryInfoItems = computed(() => [
    {
      icon: 'calendar' as const,
      label: 'Utilization Period',
      value: this.bonusPeriodRange(),
      bold: false,
    },
    { icon: 'clock' as const, label: 'Created', value: this.createdAtLabel(), bold: true },
    {
      icon: 'user' as const,
      label: 'Author',
      value: this.store.bonusPeriod()?.createdBy?.fullName ?? '—',
      bold: true,
    },
    { icon: 'calendar' as const, label: 'PI Period', value: this.piPeriodLabel(), bold: true },
  ]);

  protected readonly projectColumns: readonly TableColumn<BonusPeriodProjectScore>[] = [
    { header: 'Project', cell: (p) => p.name },
    { header: 'Target Achievement', cell: (p) => String(p.targetAchievement) },
  ];

  /** Client and Internal Projects tabs render the same columns, differing only in data source. */
  protected readonly projectItems = computed(() =>
    this.store.activeTab() === 'client'
      ? this.store.paginatedClientProjects()
      : this.store.paginatedInternalProjectScores(),
  );

  protected readonly projectEmptyMessage = computed(() =>
    this.store.activeTab() === 'client'
      ? 'No client projects found for this utilization period.'
      : 'No internal project scores found for this utilization period.',
  );

  /** View model for the projects table's pagination bar — shares one <auts-pagination> template with the history tables. */
  protected readonly projectsPaginationVm = computed(() => ({
    currentPage: this.store.currentPage(),
    totalPages: this.store.totalPages(),
    pageRangeEnd: this.store.pageRangeEnd(),
    totalItems: this.store.totalProjects(),
    pageNumbers: this.store.pageNumbers(),
    onPrev: () => this.store.prevPage(),
    onNext: () => this.store.nextPage(),
    onPage: (page: number) => this.store.goToPage(page),
  }));

  protected readonly enrichedFinanceHistoryItems = computed((): EnrichedHistoryEntry[] =>
    this.store.financeHistoryItems().map(this.enrichFinanceEntry),
  );

  protected readonly capHistoryItems = computed((): BonusCapOverrideEntry[] =>
    this.store.capHistoryItems(),
  );

  protected readonly historyEmptyMessage = computed(() =>
    this.store.activeTab() === 'cap-history'
      ? 'No cap override history found for this utilization period.'
      : 'No finance entry history found for this utilization period.',
  );

  protected readonly historyPage = computed(() =>
    this.store.activeTab() === 'cap-history'
      ? this.store.capHistoryPage()
      : this.store.financeHistoryPage(),
  );

  protected readonly historyMeta = computed(() =>
    this.store.activeTab() === 'cap-history'
      ? this.store.capHistoryMeta()
      : this.store.financeHistoryMeta(),
  );

  /** View model for the history tables' pagination bar — shares one <auts-pagination> template with the projects table. */
  protected readonly historyPaginationVm = computed(() => ({
    currentPage: this.historyPage(),
    totalPages: this.historyMeta().totalPages,
    pageRangeEnd: this.historyPage() * this.pageSize,
    totalItems: this.historyMeta().totalElements,
    pageNumbers: [] as number[],
    onPrev: () => this.onHistoryPageChange(this.historyPage() - 1),
    onNext: () => this.onHistoryPageChange(this.historyPage() + 1),
    onPage: (page: number) => this.onHistoryPageChange(page),
  }));

  protected readonly financeHistoryColumns = computed((): TableColumn<EnrichedHistoryEntry>[] => [
    {
      kind: 'template',
      header: 'Action',
      templateRef: this._historyActionCellTpl(),
      colWidth: 'w-1/6',
    },
    {
      kind: 'text',
      header: 'Actor',
      cell: (e) => e.actor?.fullName ?? e.actor?.email ?? '—',
      colWidth: 'w-1/3',
    },
    {
      kind: 'template',
      header: 'Date',
      templateRef: this._historyTimestampCellTpl(),
      colWidth: 'w-1/2',
    },
  ]);

  protected readonly capHistoryColumns = computed((): TableColumn<BonusCapOverrideEntry>[] => [
    {
      kind: 'text',
      header: 'Employee',
      cell: (e) => e.employee.fullName ?? e.employee.email ?? '—',
      colWidth: 'w-1/6',
    },
    {
      kind: 'text',
      header: 'Actor',
      cell: (e) => e.appliedBy?.fullName ?? e.appliedBy?.email ?? '—',
      colWidth: 'w-1/6',
    },
    {
      kind: 'text',
      header: 'Applied At',
      cell: (e) => formatDateLong(e.appliedAt),
      colWidth: 'w-1/6',
    },
    {
      kind: 'text',
      header: 'Affected Month',
      cell: (e) => formatMonthYear(`${e.periodYear}-${String(e.periodMonth).padStart(2, '0')}-01`),
      colWidth: 'w-1/6',
    },
    {
      kind: 'badge',
      header: 'Old Cap',
      cell: (e) => ({ label: String(e.oldMaxBonus), classes: diffBadgeClasses('error') }),
      colWidth: 'w-1/6',
    },
    {
      kind: 'badge',
      header: 'New Cap',
      cell: (e) => ({ label: String(e.newMaxBonus), classes: diffBadgeClasses('success') }),
      colWidth: 'w-1/6',
    },
  ]);

  /** Columns for the nested Employee/Old/New breakdown table shown when a history row is expanded. */
  protected historyDiffColumns(entry: EnrichedHistoryEntry): TableColumn<HistoryDiffRow>[] {
    return [
      { header: 'Employee', cell: (row) => row.fullName },
      {
        kind: 'badge',
        header: entry.oldValueLabel,
        cell: (row) => ({ label: row.oldValue, classes: diffBadgeClasses('error') }),
      },
      {
        kind: 'badge',
        header: entry.newValueLabel,
        cell: (row) => ({ label: row.newValue, classes: diffBadgeClasses('success') }),
      },
    ];
  }

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('id') ?? '';
    void this.store.load(id);
    const tab = this._route.snapshot.queryParamMap.get('tab') as BonusPeriodDetailTab | null;
    const validTabs: BonusPeriodDetailTab[] = [
      'client',
      'internal',
      'cap-history',
      'finance-history',
    ];
    if (tab && validTabs.includes(tab) && this.canViewTab(tab)) this.store.setTab(tab);
  }

  protected onTabSelect(tab: string): void {
    const value = tab as BonusPeriodDetailTab;
    if (!this.canViewTab(value)) return;
    this.store.setTab(value);
    void this._router.navigate([], { queryParams: { tab: value }, queryParamsHandling: 'merge' });
    const bonusPeriodId = this.store.bonusPeriodId();
    if (!bonusPeriodId) return;
    if (value === 'cap-history') void this.store.loadCapHistory(bonusPeriodId, 1);
    else if (value === 'finance-history') void this.store.loadFinanceHistory(bonusPeriodId, 1);
  }

  protected toggleAddProjectDropdown(event: Event): void {
    event.stopPropagation();
    this.store.toggleAddProjectDropdown();
  }

  protected onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-add-project-dropdown]')) return;
    this.store.closeAllDropdowns();
  }

  protected toggleHistoryRow(entry: EnrichedHistoryEntry): void {
    this.expandedHistoryId.update((id) => (id === entry.id ? null : entry.id));
  }

  protected onHistoryPageChange(page: number): void {
    const bonusPeriodId = this.store.bonusPeriodId();
    if (!bonusPeriodId) return;
    if (this.store.activeTab() === 'cap-history')
      void this.store.loadCapHistory(bonusPeriodId, page);
    else if (this.canViewTab('finance-history'))
      void this.store.loadFinanceHistory(bonusPeriodId, page);
  }

  private buildEnrichedHistoryEntry(
    entry: AuditLogEntry,
    rows: HistoryDiffRow[],
    options: {
      rowsLabel: string;
      oldValueLabel: string;
      newValueLabel: string;
      isCompute?: boolean;
      recordsComputed?: number | null;
    },
  ): EnrichedHistoryEntry {
    const defaultBadge =
      'rounded-md text-sm bg-brandGray-50 border-brandGray-100 text-brandGray-800';
    return {
      ...entry,
      rows,
      actionLabel: ACTION_LABELS[entry.action] ?? entry.action,
      badgeClass: ACTION_BADGE_STYLES[entry.action] ?? defaultBadge,
      formattedDate: formatDateLong(entry.performedAt),
      isCompute: options.isCompute ?? false,
      recordsComputed: options.recordsComputed ?? null,
      rowsLabel: options.rowsLabel,
      oldValueLabel: options.oldValueLabel,
      newValueLabel: options.newValueLabel,
    };
  }

  private readonly enrichFinanceEntry = (entry: AuditLogEntry): EnrichedHistoryEntry => {
    let rows: HistoryDiffRow[] = [];
    let isCompute = false;
    let recordsComputed: number | null = null;
    const before = entry.beforeState
      ? (JSON.parse(entry.beforeState) as {
          employees?: Array<{ fullName?: string; oldMaxPercent?: number | string }>;
        })
      : null;
    const after = entry.afterState
      ? (JSON.parse(entry.afterState) as {
          employees?: Array<{ fullName?: string; newMaxPercent?: number }>;
          recordsComputed?: number;
        })
      : null;
    if (entry.action === 'COMPUTE') {
      isCompute = true;
      recordsComputed = after?.recordsComputed ?? null;
    } else {
      const afterEmployees = after?.employees ?? [];
      const beforeEmployees = before?.employees ?? [];
      rows = afterEmployees.map((e, i) => ({
        id: `${entry.id}-${i}`,
        fullName: e.fullName ?? beforeEmployees[i]?.fullName ?? '—',
        oldValue:
          beforeEmployees[i]?.oldMaxPercent == null
            ? '—'
            : String(beforeEmployees[i].oldMaxPercent),
        newValue: e.newMaxPercent == null ? '—' : String(e.newMaxPercent),
      }));
    }
    return this.buildEnrichedHistoryEntry(entry, rows, {
      rowsLabel: 'updated',
      oldValueLabel: 'Old Max %',
      newValueLabel: 'New Max %',
      isCompute,
      recordsComputed,
    });
  };
}
