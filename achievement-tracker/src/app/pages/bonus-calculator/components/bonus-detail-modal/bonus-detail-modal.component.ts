import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { EmployeeScoreGroup, IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { MONTH_NAMES } from '@core/data/date.data';

type ModalRow = {
  month: string;
  bonusPerPosition: string;
  bonusScores: string;
};

@Component({
  selector: 'auts-bonus-detail-modal',
  imports: [IconComponent],
  templateUrl: './bonus-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class BonusDetailModalComponent {
  public readonly group = input.required<EmployeeScoreGroup>();
  public readonly piPeriodLabel = input<string | null>(null);

  public readonly closed = output<void>();

  protected readonly initials = computed(() =>
    this.group()
      .primary.employee.fullName.split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  protected readonly rows = computed<ModalRow[]>(() => {
    const g = this.group();
    const all: IndividualMonthlyScoreItem[] = [g.primary, ...g.extras];
    return all
      .slice()
      .sort((a, b) =>
        a.periodYear !== b.periodYear
          ? a.periodYear - b.periodYear
          : a.periodMonth - b.periodMonth,
      )
      .map((item) => ({
        month: MONTH_NAMES[item.periodMonth - 1] ?? '',
        bonusPerPosition: item.maxBonus != null ? `${item.maxBonus.toFixed(2)}%` : '—',
        bonusScores: `${item.weightedAmount.toFixed(2)}%`,
      }));
  });
}
