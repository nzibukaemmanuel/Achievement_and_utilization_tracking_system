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
import { toInitials } from '@helpers/string.utils';
import { formatDateShort } from '@helpers/date.utils';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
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
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { UserService } from '@core/services/user/user.service';
import { UtilizationBonusExportService } from '@core/services/utilization-bonus/utilization-bonus-export.service';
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
import type { EarnedBonusItem, MonthlyEarnedBonusItem } from '@core/types/bonus-scores.types';
import { BonusStatus } from '@core/enums/bonus-status.enum';
import { StaffingView } from '@core/enums/staffing-view.enum';

@Component({
  selector: 'auts-bonus-calculator-page',
  imports: [
    NgTemplateOutlet,
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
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
  protected readonly pageSize = PAGE_SIZE;

  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _bonusPeriodService = inject(BonusPeriodService);
  private readonly _userService = inject(UserService);
  private readonly _exportService = inject(UtilizationBonusExportService);
  private readonly _employeeNameTpl =
    viewChild.required<TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>>('employeeNameTpl');
  private readonly _capEmployeeNameTpl =
    viewChild.required<TemplateRef<{ $implicit: MonthlyEarnedBonusItem }>>('capEmployeeNameTpl');
  private readonly _bonusScoreNameTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('bonusScoreNameTpl');
  private readonly _bonusScoreChevronTpl =
    viewChild.required<TemplateRef<{ $implicit: EarnedBonusItem }>>('bonusScoreChevronTpl');

  protected readonly isAdmin = computed(() => hasRole(this._userService.role(), ADMIN_ONLY));
  protected readonly tabs = BONUS_CALCULATOR_TABS;
  protected readonly staffingViewModes = STAFFING_VIEW_MODES;
  protected readonly exporting = signal(false);

  protected readonly isFinance = computed(() => this.store.isFinanceView());

  protected readonly isBonusPeriodCompleted = computed(
    () =>
      this.store.selectedBonusPeriod()?.status === BonusStatus.Finalized ||
      this.store.selectedBonusPeriod()?.status === BonusStatus.Closed,
  );

  /** Once a Utilization Period reaches Finance Review, Staffing can no longer recompute scores. */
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
    () =>
      this.store.finalizingBonusPeriod() ||
      this.isBonusPeriodCompleted() ||
      this.store.hasMissingMaxSalaries(),
  );

  protected readonly finalizeBlockedByMissingSalaries = computed(
    () => !this.isBonusPeriodCompleted() && this.store.hasMissingMaxSalaries(),
  );

  protected readonly finalizeTooltip =
    'Set Max Salary for all employees before finalizing this Utilization Period.';

  protected readonly canEditSalary = computed(
    () =>
      this.isFinance() &&
      (this.store.selectedBonusPeriod()?.status === BonusStatus.FinanceReview ||
        this.isBonusPeriodCompleted()),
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

  protected readonly BonusStatus = BonusStatus;
  protected readonly StaffingView = StaffingView;

  protected readonly MAX_PERCENT_FILTER_OPTIONS = [
    { value: 'all', label: 'All statuses' },
    { value: 'pending', label: 'Missing' },
    { value: 'filled', label: 'Complete' },
  ] as const;

  public ngOnInit() {
    this._route.params.subscribe((routeParams) => {
      const view: ViewMode = routeParams['view'] === 'finance' ? 'finance' : 'staffing';
      this.store.setViewMode(view);

      const bonusPeriodId: string | null =
        this._route.snapshot.queryParams['bonusPeriodId'] ?? null;
      if (bonusPeriodId) {
        void this.store.initialize(bonusPeriodId);
        return;
      }

      this._bonusPeriodService.load().then(async () => {
        const justEnded = await this._bonusPeriodService.getJustEndedBonusPeriod();
        await this.store.initialize(justEnded?.id ?? null);
        if (justEnded && this.store.totalElements() === 0) {
          await this.store.selectBonusPeriod('');
        }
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
      this.store.maxPercentOfSalaryMap(),
      this.store.maxBonusMap(),
      this.canEditSalary()
        ? {
            isEditingSalary: this.store.isEditingSalary(),
            salaryEdits: this.store.salaryEdits(),
            salaryEditErrors: this.store.salaryEditErrors(),
            onSalaryEdit: (employeeId, value) => this.store.onSalaryEdit(employeeId, value),
          }
        : undefined,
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
    if (!this.isFinance() || this.store.isEditingSalary()) return;
    void this.store.selectEmployee(item);
  }

  protected openBonusScoreModal(item: EarnedBonusItem): void {
    void this.store.selectBonusScoreEmployee(item);
  }

  protected async onExportClicked(): Promise<void> {
    const bonusPeriod = this.store.selectedBonusPeriod();
    if (!bonusPeriod || this.exporting()) return;
    this.exporting.set(true);
    try {
      await this._exportService.export(bonusPeriod);
    } finally {
      this.exporting.set(false);
    }
  }
}
