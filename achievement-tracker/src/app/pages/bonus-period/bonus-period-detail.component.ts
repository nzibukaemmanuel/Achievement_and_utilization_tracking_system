import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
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
import type { TabItem } from '@core/types/tab-nav.types';
import type { BonusPeriodDetailTab } from '@core/types/store.types';
import type {
  BonusCapOverrideEntry,
  BonusPeriodProjectScore,
} from '@core/types/bonus-period.types';
import type { TableColumn } from '@core/types/table.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { formatDateLong, formatMonthYear, shortMonth } from '@helpers/date.utils';
import { toInitials } from '@helpers/string.utils';

/** Shared Tailwind classes for the old/new value badges in the cap override history table — only the color palette differs between them. */
function diffBadgeClasses(tone: 'error' | 'success'): string {
  const palette =
    tone === 'error'
      ? 'border-brandError-100 bg-brandError-50 text-brandError-700'
      : 'border-brandSuccess-100 bg-brandSuccess-50 text-brandSuccess-700';
  return `inline-flex items-center rounded-md border px-2.5 py-0.5 font-inter text-xs ${palette}`;
}

@Component({
  selector: 'auts-bonus-period-detail',
  imports: [
    NgTemplateOutlet,
    BreadcrumbComponent,
    EmptyStateComponent,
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
  protected readonly toInitials = toInitials;

  private readonly _employeeCellTpl =
    viewChild.required<TemplateRef<{ $implicit: BonusCapOverrideEntry }>>('employeeCellTpl');

  /** Tabs filtered by role — e.g. Cap Override History is hidden from Finance. */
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

  protected readonly projectEmptyTitle = computed(() =>
    this.store.activeTab() === 'client' ? 'No Client Projects' : 'No Internal Projects',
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

  protected readonly capHistoryItems = computed((): BonusCapOverrideEntry[] =>
    this.store.capHistoryItems(),
  );

  protected readonly historyEmptyMessage =
    'No cap override history found for this utilization period.';

  /** View model for the history table's pagination bar — shares one <auts-pagination> template with the projects table. */
  protected readonly historyPaginationVm = computed(() => ({
    currentPage: this.store.capHistoryPage(),
    totalPages: this.store.capHistoryMeta().totalPages,
    pageRangeEnd: this.store.capHistoryPage() * this.pageSize,
    totalItems: this.store.capHistoryMeta().totalElements,
    pageNumbers: [] as number[],
    onPrev: () => this.onHistoryPageChange(this.store.capHistoryPage() - 1),
    onNext: () => this.onHistoryPageChange(this.store.capHistoryPage() + 1),
    onPage: (page: number) => this.onHistoryPageChange(page),
  }));

  protected readonly capHistoryColumns = computed((): TableColumn<BonusCapOverrideEntry>[] => [
    {
      kind: 'template',
      header: 'Employee',
      templateRef: this._employeeCellTpl(),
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
    {
      kind: 'text',
      header: 'Affected Month',
      cell: (e) => formatMonthYear(`${e.periodYear}-${String(e.periodMonth).padStart(2, '0')}-01`),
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
  ]);

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('id') ?? '';
    void this.store.load(id);
    const tab = this._route.snapshot.queryParamMap.get('tab') as BonusPeriodDetailTab | null;
    const validTabs: BonusPeriodDetailTab[] = ['client', 'internal', 'cap-history'];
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

  protected onHistoryPageChange(page: number): void {
    const bonusPeriodId = this.store.bonusPeriodId();
    if (!bonusPeriodId) return;
    if (this.store.activeTab() === 'cap-history')
      void this.store.loadCapHistory(bonusPeriodId, page);
  }

  protected onCapHistorySearchChange(search: string): void {
    const bonusPeriodId = this.store.bonusPeriodId();
    if (!bonusPeriodId) return;
    this.store.setCapHistorySearch(bonusPeriodId, search);
  }
}
