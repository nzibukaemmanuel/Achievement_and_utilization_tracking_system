import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { EmployeeScoreGroup } from '@core/types/bonus-calculator.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';

@Component({
  selector: 'auts-bonus-scores-table',
  imports: [PaginationComponent, IconComponent],
  templateUrl: './bonus-scores-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusScoresTableComponent {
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
  public readonly rowClicked = output<EmployeeScoreGroup>();

  protected getInitials(fullName: string): string {
    return fullName
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  protected formatMaxBonus(group: EmployeeScoreGroup): string {
    const v = group.primary.maxBonus;
    return v != null ? `${v.toFixed(2)}%` : '—';
  }

  protected formatWeightedAmount(group: EmployeeScoreGroup): string {
    return `${group.primary.weightedAmount.toFixed(2)}%`;
  }
}
