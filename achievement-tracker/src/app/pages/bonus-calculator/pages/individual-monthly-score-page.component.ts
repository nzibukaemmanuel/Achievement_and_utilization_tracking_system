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
import { ActivatedRoute, Router } from '@angular/router';
import { toInitials } from '@helpers/string.utils';
import { formatDateShort } from '@helpers/date.utils';
import { ButtonComponent, ButtonVariant } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
import { IconComponent, IconName } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { ADMIN_ONLY, FINANCE_ONLY, hasRole } from '@helpers/permissions';
import { UserService } from '@core/services/user/user.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { UtilizationBonusExportService } from '@core/services/utilization-bonus/utilization-bonus-export.service';
import {
  BONUS_CALCULATOR_TABS,
  buildMonthlyScoreColumns,
  buildMonthlyScoreTableGroups,
} from '@core/data/bonus-calculator.data';

@Component({
  selector: 'auts-bonus-calculator-page',
  imports: [
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    IconComponent,
    TableComponent,
    PaginationComponent,
    TabNavComponent,
  ],
  providers: [BonusCalculatorStore],
  templateUrl: './individual-monthly-score-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusCalculatorPageComponent implements OnInit {
  protected readonly store = inject(BonusCalculatorStore);
  protected readonly pageSize = PAGE_SIZE;

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly userService = inject(UserService);
  private readonly bonusPeriodService = inject(BonusPeriodService);
  private readonly employeeNameTpl =
    viewChild.required<TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>>('employeeNameTpl');

  private readonly exportService = inject(UtilizationBonusExportService);

  protected readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));
  private readonly isFinanceView = signal(false);
  protected readonly exporting = signal(false);

  protected readonly tabs = BONUS_CALCULATOR_TABS;

  protected readonly actionButtonConfig = computed<{
    label: string;
    icon: IconName;
    iconSize: number;
    disabled: boolean;
    variant: ButtonVariant;
  }>(() =>
    this.isFinance()
      ? {
          label: 'Export Monthly Bonus',
          icon: 'download',
          iconSize: 14,
          disabled: !this.store.bonusPeriodId() || this.exporting(),
          variant: 'secondary',
        }
      : {
          label: 'Calculate Monthly Scores',
          icon: 'calculator',
          iconSize: 16,
          disabled: !this.store.bonusPeriodId() || this.store.computing(),
          variant: 'primary',
        },
  );

  protected readonly isFinance = computed(
    () =>
      hasRole(this.userService.role(), FINANCE_ONLY) || (this.isAdmin() && this.isFinanceView()),
  );

  /** True only when an admin is browsing the Finance tab, not for actual Finance-role users. */
  protected readonly isAdminViewingFinance = computed(() => this.isAdmin() && this.isFinanceView());

  public ngOnInit() {
    this.route.params.subscribe((params) => {
      this.isFinanceView.set(params['view'] === 'finance');

      const bonusPeriodId: string | null = this.route.snapshot.queryParams['bonusPeriodId'] ?? null;
      if (bonusPeriodId) {
        void this.store.initialize(bonusPeriodId);
        return;
      }

      this.bonusPeriodService.load().then(() => {
        const latest = this.bonusPeriodService.bonusPeriods()[0] ?? null;
        void this.store.initialize(latest?.id ?? null);
      });
    });
  }

  protected onBonusPeriodSelect(id: string): void {
    void this.store.selectBonusPeriod(id);
    void this.router.navigate([], {
      queryParams: id ? { bonusPeriodId: id } : {},
      queryParamsHandling: 'merge',
    });
  }

  protected readonly tableGroups = computed(() =>
    buildMonthlyScoreTableGroups(this.store.filteredScores()),
  );

  protected readonly columns = computed(() =>
    buildMonthlyScoreColumns(this.employeeNameTpl(), this.isFinance()),
  );

  /** Finance has no Project column so the expand badge falls on the first data column (index 0). */
  protected readonly groupBadgeColumnIndex = computed(() => (this.isFinance() ? 0 : 1));

  protected readonly tableTitle = computed(() => {
    const label = this.store.bonusPeriodLabel();
    return label ? `${label} Monthly Scores` : '';
  });

  protected readonly lastCalculatedLabel = computed(() => {
    const iso = this.store.lastComputedAt();
    return iso ? formatDateShort(iso) : '';
  });

  protected readonly toInitials = toInitials;

  protected onActionButtonClicked(): void {
    if (this.isFinance()) {
      void this.onExportClicked();
    } else {
      this.store.computeScores();
    }
  }

  protected async onExportClicked(): Promise<void> {
    const bonusPeriodId = this.store.bonusPeriodId();
    if (!bonusPeriodId || this.exporting()) return;
    this.exporting.set(true);
    try {
      await this.exportService.export(bonusPeriodId);
    } finally {
      this.exporting.set(false);
    }
  }

  protected viewBonusScores(): void {
    const bonusPeriodId = this.store.bonusPeriodId();
    const queryParams: Record<string, string> = {};
    if (bonusPeriodId) queryParams['bonusPeriodId'] = bonusPeriodId;
    const view = this.route.snapshot.params['view'] ?? 'staffing';
    void this.router.navigate([`/bonus-calculator/bonus-scores/${view}`], { queryParams });
  }
}
