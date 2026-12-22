import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { toInitials } from '@helpers/string.utils';
import { formatDateShort } from '@helpers/date.utils';
import { lastFinalizedBonusPeriod } from '@helpers/bonus-period.utils';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EligibilityBadgeComponent } from '@shared/components/eligibility-badge/eligibility-badge.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import type { IndividualMonthlyScoreItem, ViewMode } from '@core/types/bonus-calculator.types';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { UserService } from '@core/services/user/user.service';
import { UtilizationBonusExportService } from '@core/services/utilization-bonus/utilization-bonus-export.service';
import {
  buildBonusCalculatorQuery,
  parseBonusCalculatorQuery,
} from '@helpers/bonus-calculator-url.utils';
import { ADMIN_AND_STAFFING, ADMIN_ONLY, hasRole } from '@helpers/permissions';
import {
  BONUS_CALCULATOR_TABS,
  SENIORITY_LABELS,
  STAFFING_VIEW_MODES,
  buildBonusDetailRows,
  buildBonusScoresColumns,
  buildCapOverrideColumns,
  buildMonthlyScoreColumns,
  buildMonthlyScoreTableGroups,
} from '@core/data/bonus-calculator.data';
import {
  BONUS_PERIOD_STATUS_BADGE_CLASSES,
  BONUS_PERIOD_STATUS_LABELS,
  DEFAULT_BONUS_PERIOD_STATUS_BADGE_CLASSES,
} from '@core/data/bonus-period.data';
import type {
  BonusScoresExportFormat,
  EarnedBonusItem,
  MonthlyEarnedBonusItem,
} from '@core/types/bonus-scores.types';
import { BonusStatus } from '@core/enums/bonus-status.enum';
import { StaffingView } from '@core/enums/staffing-view.enum';
import type { UtilizationBonusExportFormat } from '@core/types/utilization-bonus.types';

@Component({
  selector: 'auts-bonus-calculator-page',
  host: { '(document:click)': 'closeExportMenu($event)' },
  imports: [
    NgTemplateOutlet,
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EligibilityBadgeComponent,
    EmptyStateComponent,
    SpinnerComponent,
    IconComponent,
    TableComponent,
    PaginationComponent,
    AddModalComponent,
    TabNavComponent,
    ConfirmationModalComponent,
    TooltipComponent,
  ],
  providers: [BonusCalculatorStore],
  templateUrl: './individual-monthly-score-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusCalculatorPageComponent implements OnInit {
  protected readonly store = inject(BonusCalculatorStore);

  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _bonusPeriodService = inject(BonusPeriodService);
  private readonly _userService = inject(UserService);
  private readonly _exportService = inject(UtilizationBonusExportService);
  private readonly _employeeNameTpl =
    viewChild.required<TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>>('employeeNameTpl');
  private readonly _scoreEligibilityTpl =
    viewChild.required<TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>>(
      'eligibilityCellTpl',
    );
  private readonly _capEmployeeNameTpl =
    viewChild.required<TemplateRef<{ $implicit: MonthlyEarnedBonusItem }>>('capEmployeeNameTpl');
  private readonly _bonusScoreNameTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('bonusScoreNameTpl');
  private readonly _bonusScoreChevronTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('bonusScoreChevronTpl');

  protected readonly isAdmin = computed(() => hasRole(this._userService.role(), ADMIN_ONLY));
  protected readonly tabs = BONUS_CALCULATOR_TABS;
  protected readonly staffingViewModes = STAFFING_VIEW_MODES;
  /** The page that lists the rows the last calculation skipped, for the period on screen. */
  protected readonly skippedRowsPath = computed(
    () => `/bonus-calculator/skipped/${this.store.bonusPeriodId()}`,
  );
  /**
   * The view, filters and page on screen, sent along so the skipped rows page can bring the user
   * back to the same place instead of the default view.
   */
  protected readonly skippedRowsReturnQuery = computed(() =>
    Object.fromEntries(
      Object.entries(
        buildBonusCalculatorQuery(this.store.bonusPeriodId(), {
          employeeSearch: this.store.employeeSearch(),
          selectedMonth: this.store.selectedMonth(),
          countryFilter: this.store.countryFilter(),
          staffingView: this.store.staffingView(),
          currentPage: this.store.currentPage(),
          pageSize: this.store.pageSize(),
        }),
      ).filter(([, value]) => value !== null),
    ),
  );
  protected readonly exporting = signal(false);
  protected readonly exportMenuOpen = signal(false);
  protected readonly exportFormats: readonly {
    label: string;
    format: UtilizationBonusExportFormat;
  }[] = [
    { label: 'Excel (.xlsx)', format: 'excel' },
    { label: 'PDF (.pdf)', format: 'pdf' },
  ];

  protected readonly isFinance = computed(() => this.store.isFinanceView());

  protected readonly isBonusPeriodCompleted = computed(
    () =>
      this.store.selectedBonusPeriod()?.status === BonusStatus.Finalized ||
      this.store.selectedBonusPeriod()?.status === BonusStatus.Closed,
  );

  protected readonly isPastComputing = computed(
    () =>
      this.store.selectedBonusPeriod()?.status === BonusStatus.FinanceReview ||
      this.isBonusPeriodCompleted(),
  );

  protected readonly exportTooltip = computed(() => {
    const label = this.store.bonusPeriodLabel();
    return `Bonus Period ${label} is not FINALIZED/CLOSED`;
  });

  protected readonly finalizeDisabled = computed(
    () => this.store.finalizingBonusPeriod() || this.isBonusPeriodCompleted(),
  );

  protected readonly canEditCap = computed(
    () =>
      hasRole(this._userService.role(), ADMIN_AND_STAFFING) &&
      this.store.viewMode() === 'staffing' &&
      this.store.selectedBonusPeriod()?.status === BonusStatus.Computing &&
      this.store.staffingView() === StaffingView.Bonuses,
  );

  protected readonly canFinalizeCaps = computed(
    () =>
      hasRole(this._userService.role(), ADMIN_AND_STAFFING) &&
      this.store.viewMode() === 'staffing' &&
      this.store.selectedBonusPeriod()?.status === BonusStatus.Computing,
  );

  /** The URL is only written once the selections from it have been restored. */
  private readonly _urlSyncReady = signal(false);

  constructor() {
    effect(() => {
      if (!this._urlSyncReady()) return;
      const queryParams = buildBonusCalculatorQuery(this.store.bonusPeriodId(), {
        employeeSearch: this.store.employeeSearch(),
        selectedMonth: this.store.selectedMonth(),
        countryFilter: this.store.countryFilter(),
        staffingView: this.store.staffingView(),
        currentPage: this.store.currentPage(),
        pageSize: this.store.pageSize(),
      });
      untracked(() => {
        void this._router.navigate([], {
          relativeTo: this._route,
          queryParams,
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      });
    });
  }

  protected readonly BonusStatus = BonusStatus;
  protected readonly StaffingView = StaffingView;

  public ngOnInit() {
    this._route.params.subscribe((routeParams) => {
      const view: ViewMode = routeParams['view'] === 'finance' ? 'finance' : 'staffing';
      this.store.setViewMode(view);

      const queryParams = this._route.snapshot.queryParams;
      const bonusPeriodId: string | null = queryParams['bonusPeriodId'] ?? null;
      const filters = parseBonusCalculatorQuery(queryParams);
      const initialize = (id: string | null) =>
        Object.keys(filters).length > 0
          ? this.store.initializeWithFilters(id, filters)
          : this.store.initialize(id);

      if (bonusPeriodId) {
        void initialize(bonusPeriodId);
        this._urlSyncReady.set(true);
        return;
      }

      // No period in the URL: open the last finalized one, or show the empty state when there is none.
      void this._bonusPeriodService.load().then(async () => {
        const defaultPeriod = lastFinalizedBonusPeriod(this._bonusPeriodService.bonusPeriods());
        this._urlSyncReady.set(true);
        if (defaultPeriod) await initialize(defaultPeriod.id);
        else await this.store.initializeWithoutPeriod();
      });
    });
  }

  protected onBonusPeriodSelect(id: string): void {
    void this.store.selectBonusPeriod(id);
    void this._router.navigate([], {
      queryParams: id ? { bonusPeriodId: id } : {},
      queryParamsHandling: 'merge',
    });
  }

  protected readonly tableGroups = computed(() =>
    buildMonthlyScoreTableGroups(this.store.filteredScores()),
  );

  protected readonly columns = computed(() =>
    buildMonthlyScoreColumns(
      this._employeeNameTpl(),
      this.isFinance(),
      this.store.maxBonusMap(),
      this._scoreEligibilityTpl(),
    ),
  );

  protected readonly capOverrideColumns = computed(() =>
    buildCapOverrideColumns(
      this._capEmployeeNameTpl(),
      this.store.isEditingCap()
        ? {
            capEdits: this.store.capEdits(),
            capEditErrors: this.store.capEditErrors(),
            onCapEdit: (mebId, value) => this.store.onCapEdit(mebId, value),
          }
        : undefined,
    ),
  );

  protected readonly capTableGroups = computed(() =>
    this.store.paginatedMonthlyEarnedBonusGroups(),
  );

  protected readonly bonusScoresColumns = computed(() =>
    buildBonusScoresColumns(
      this._bonusScoreNameTpl(),
      this._bonusScoreChevronTpl(),
      this.store.bonusScoresProjectMap(),
      this.store.bonusScoresSeniorityMap(),
    ),
  );

  protected readonly tableTitle = computed(() => {
    const label = this.store.bonusPeriodLabel();
    if (!label) return '';
    if (this.isFinance()) return `${label} Monthly Scores`;
    const modeLabel =
      STAFFING_VIEW_MODES.find((mode) => mode.value === this.store.staffingView())?.label ??
      'Monthly Scores';
    return `${label} ${modeLabel}`;
  });

  protected readonly hasActiveFilters = computed(
    () =>
      this.store.employeeSearch().trim() !== '' ||
      this.store.selectedMonth() !== '' ||
      this.store.countryFilter() !== '',
  );

  protected readonly noResultsDescription = computed(() => {
    const search = this.store.employeeSearch().trim();
    return search
      ? `No employees match "${search}". Try a different search or clear your filters.`
      : 'No employees match the selected filters. Try changing or clearing them.';
  });

  protected clearFilters(): void {
    void this.store.clearFilters();
  }

  protected readonly bpStatusLabel = computed(() => {
    const status = this.store.selectedBonusPeriod()?.status;
    return status ? (BONUS_PERIOD_STATUS_LABELS[status] ?? status) : '';
  });

  protected readonly bpStatusBadgeClass = computed(
    () =>
      BONUS_PERIOD_STATUS_BADGE_CLASSES[this.store.selectedBonusPeriod()?.status ?? ''] ??
      DEFAULT_BONUS_PERIOD_STATUS_BADGE_CLASSES,
  );

  protected readonly lastCalculatedLabel = computed(() => {
    const iso = this.store.lastComputedAt();
    return iso ? formatDateShort(iso) : '';
  });

  protected readonly finalizeBonusPeriodConfirmMessage = computed(() => {
    const code = (this.store.selectedBonusPeriod()?.code ?? '').replaceAll('-', '‑');
    return `This locks all bonus calculations for ${code}. Amounts can’t be edited after finalizing.`;
  });

  protected readonly finalizeCapsConfirmMessage = computed(() => {
    const code = (this.store.selectedBonusPeriod()?.code ?? '').replaceAll('-', '‑');
    return `This submits staffing Max Bonus Caps for ${code} for finance review. Max Bonus Caps can’t be edited after submitting.`;
  });

  protected readonly finalizedBannerMessage = computed(() => {
    const bp = this.store.selectedBonusPeriod();
    if (!bp) return '';
    const code = bp.code.replaceAll('-', '‑');
    const name = this.store.finalizedByName();
    const dateIso = this.store.finalizedAt();
    if (!name || !dateIso) return `Utilization Bonus data finalized for ${code}.`;
    const date = formatDateShort(dateIso);
    return `Utilization Bonus data finalized for ${code}. Finalized by ${name} on ${date}`;
  });

  protected readonly toInitials = toInitials;

  protected readonly bonusSeniorityLabel = computed(() => {
    const emp = this.store.selectedEmployee();
    if (!emp) return '';
    return SENIORITY_LABELS[emp.seniorityLevel] ?? emp.seniorityLevel;
  });

  protected readonly bonusTotalScore = computed(() => {
    const emp = this.store.selectedEmployee();
    if (!emp) return '';
    return `${emp.score.toFixed(2)}%`;
  });

  protected readonly bonusRows = computed<BonusDetailRow[]>(() =>
    buildBonusDetailRows(this.store.selectedEmployeeMonthlyBonuses()),
  );

  protected openModal(item: IndividualMonthlyScoreItem): void {
    if (!this.isFinance()) return;
    void this.store.selectEmployee(item);
  }

  protected openBonusScoreModal(item: EarnedBonusItem): void {
    void this.store.selectBonusScoreEmployee(item);
  }

  protected toggleExportMenu(): void {
    this.exportMenuOpen.update((open) => !open);
  }

  protected closeExportMenu(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-export-dropdown]')) return;
    this.exportMenuOpen.set(false);
  }

  /** The Export button belongs to the Bonus Scores view of the staffing tab only. */
  protected readonly isBonusScoresView = computed(
    () => !this.isFinance() && this.store.staffingView() === StaffingView.BonusScores,
  );

  /** Nothing to export while the list loads, while an export runs, or when the filters leave no rows. */
  protected readonly canExportBonusScores = computed(
    () =>
      !this.store.bonusScoresLoading() &&
      !this.store.exportingBonusScores() &&
      this.store.filteredBonusScores().length > 0,
  );

  protected async onBonusScoresExportClicked(format: BonusScoresExportFormat): Promise<void> {
    this.exportMenuOpen.set(false);
    await this.store.exportBonusScores(format);
  }

  protected async onExportClicked(format: UtilizationBonusExportFormat): Promise<void> {
    this.exportMenuOpen.set(false);
    const bonusPeriod = this.store.selectedBonusPeriod();
    if (!bonusPeriod || this.exporting()) return;
    this.exporting.set(true);
    try {
      await this._exportService.export(
        bonusPeriod,
        format,
        this.store.exportWarning(),
        this.store.countryFilter() || null,
      );
    } finally {
      this.exporting.set(false);
    }
  }
}
