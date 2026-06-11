import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import type { EmployeeScoreGroup, IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';

@Component({
  selector: 'auts-grouped-scores-table',
  imports: [PaginationComponent],
  templateUrl: './grouped-scores-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupedScoresTableComponent {
  public readonly groups = input.required<EmployeeScoreGroup[]>();
  public readonly currentPage = input.required<number>();
  public readonly totalPages = input.required<number>();
  public readonly totalElements = input.required<number>();
  public readonly pageRangeEnd = input.required<number>();
  public readonly pageNumbers = input.required<(number | '...')[]>();
  public readonly pageSize = input<number>(PAGE_SIZE);

  public readonly prevClicked = output<void>();
  public readonly nextClicked = output<void>();
  public readonly pageClicked = output<number>();

  protected readonly expandedId = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.groups();
      this.expandedId.set(null);
    });
  }

  protected toggleExpand(employeeId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.expandedId.update((current) => (current === employeeId ? null : employeeId));
  }

  protected getInitials(fullName: string): string {
    return fullName
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  protected formatScore(item: IndividualMonthlyScoreItem): {
    projectScore: string;
    attainedBonus: string;
  } {
    return {
      projectScore: `${item.pta.taScore.toFixed(2)}%`,
      attainedBonus: `${item.weightedAmount.toFixed(2)}%`,
    };
  }
}
