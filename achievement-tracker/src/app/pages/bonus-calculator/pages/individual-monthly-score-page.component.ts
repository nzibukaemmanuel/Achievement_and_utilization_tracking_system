import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { formatDate } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableColumn, TableComponent, TableGroup } from '@shared/ui-kit/table/table.component';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { FINANCE_ONLY, hasRole } from '@helpers/permissions';
import { UserService } from '@core/services/user/user.service';
import { SENIORITY_LABELS } from '@core/data/bonus-calculator.data';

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
  private readonly employeeNameTpl =
    viewChild.required<TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>>('employeeNameTpl');

  protected readonly isFinance = computed(() => hasRole(this.userService.role(), FINANCE_ONLY));

  public ngOnInit(): void {
    const piPeriodId: string | null = this.route.snapshot.queryParams['piPeriodId'] ?? null;
    void this.store.initialize(piPeriodId);
  }

  protected onPiPeriodSelect(id: string): void {
    void this.store.selectPiPeriod(id);
    void this.router.navigate([], {
      queryParams: id ? { piPeriodId: id } : {},
      queryParamsHandling: 'replace',
    });
  }

  protected readonly tableGroups = computed((): TableGroup<IndividualMonthlyScoreItem>[] =>
    this.store.filteredScores().map((g) => ({
      groupId: g.employeeId,
      primary: g.primary,
      extras: g.extras,
    })),
  );

  protected readonly columns = computed((): TableColumn<IndividualMonthlyScoreItem>[] => {
    const nameTpl = this.employeeNameTpl();
    if (this.isFinance()) {
      return [
        { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
        {
          header: 'Position',
          cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
          colWidth: 'w-44',
        },
        {
          header: 'Max Bonus per Position',
          cell: (item) => (item.maxBonus == null ? '—' : String(item.maxBonus)),
          colWidth: 'w-44',
        },
        {
          header: 'Bonus Scores',
          cell: (item) => `${item.weightedAmount.toFixed(2)}%`,
          colWidth: 'w-36',
        },
      ];
    }
    return [
      { kind: 'template', header: 'Employee Name', templateRef: nameTpl, colWidth: 'w-64' },
      { header: 'Project', cell: (item) => item.project.name, colWidth: 'w-48' },
      {
        header: 'Position',
        cell: (item) => SENIORITY_LABELS[item.seniorityLevel] ?? item.seniorityLevel,
        colWidth: 'w-44',
      },
      { header: 'Capacity', cell: (item) => `${item.capacityPercent}%`, colWidth: 'w-32' },
      {
        header: 'Project Score',
        cell: (item) => `${item.pta.taScore.toFixed(2)}%`,
        colWidth: 'w-32',
      },
      {
        header: 'Attained Bonus',
        cell: (item) => `${item.weightedAmount.toFixed(2)}%`,
        colWidth: 'w-36',
      },
    ];
  });

  /** Finance has no Project column so the expand badge falls on the first data column (index 0). */
  protected readonly groupBadgeColumnIndex = computed(() => (this.isFinance() ? 0 : 1));

  protected viewBonusScores(): void {
    const piPeriodId = this.store.piPeriodId();
    void this.router.navigate(['/bonus-calculator/bonus-scores'], {
      queryParams: piPeriodId ? { piPeriodId } : {},
    });
  }

  protected formatLastCalculated(isoString: string): string {
    return formatDate(isoString, 'd MMM y', 'en-GB');
  }

  protected getInitials(fullName: string): string {
    return fullName
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }
}
