import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, viewChild } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
import { TableColumn, TableComponent, TableGroup } from '@shared/ui-kit/table/table.component';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';

@Component({
  selector: 'auts-bonus-calculator-page',
  imports: [
    ButtonComponent,
    SearchBarComponent,
    DropdownFilterComponent,
    EmptyStateComponent,
    SpinnerComponent,
    TableComponent,
    PaginationComponent,
  ],
  providers: [BonusCalculatorStore],
  templateUrl: './individual-monthly-score-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusCalculatorPageComponent {
  protected readonly store = inject(BonusCalculatorStore);
  protected readonly pageSize = PAGE_SIZE;

  private readonly employeeNameTpl = viewChild.required<TemplateRef<{ $implicit: IndividualMonthlyScoreItem }>>('employeeNameTpl');

  protected readonly tableGroups = computed((): TableGroup<IndividualMonthlyScoreItem>[] =>
    this.store.filteredScores().map((g) => ({
      groupId: g.employeeId,
      primary: g.primary,
      extras: g.extras,
    })),
  );

  protected readonly columns = computed((): TableColumn<IndividualMonthlyScoreItem>[] => [
    { kind: 'template', header: 'Employee Name', templateRef: this.employeeNameTpl(), colWidth: 'w-64' },
    { header: 'Project', cell: (item) => item.project.name, colWidth: 'w-48' },
    { header: 'Position', cell: (item) => item.seniorityLevel, colWidth: 'w-44' },
    { header: 'Capacity %', cell: (item) => `${item.capacityPercent}%`, colWidth: 'w-32' },
    { header: 'Project Score', cell: (item) => `${item.pta.taScore.toFixed(2)}%`, colWidth: 'w-32' },
    { header: 'Attained Bonus', cell: (item) => `${item.weightedAmount.toFixed(2)}%`, colWidth: 'w-36' },
  ]);

  protected getInitials(fullName: string): string {
    return fullName
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }
}
