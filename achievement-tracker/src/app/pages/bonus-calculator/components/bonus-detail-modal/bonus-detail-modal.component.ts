import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import type { EmployeeScoreGroup, IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import { MONTH_NAMES } from '@core/data/date.data';

type ModalRow = {
  month: string;
  project: string;
  bonus: string;
};

@Component({
  selector: 'auts-bonus-detail-modal',
  imports: [IconComponent, SpinnerComponent],
  templateUrl: './bonus-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class BonusDetailModalComponent {
  public readonly employee = input.required<{ fullName: string; seniorityLevel: string }>();
  public readonly monthlyGroups = input.required<EmployeeScoreGroup[]>();
  public readonly loading = input<boolean>(false);
  public readonly piPeriodLabel = input<string | null>(null);

  public readonly closed = output<void>();

  protected readonly initials = computed(() =>
    this.employee()
      .fullName.split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  protected readonly rows = computed<ModalRow[]>(() => {
    const allItems: IndividualMonthlyScoreItem[] = [];
    this.monthlyGroups().forEach((g) => {
      allItems.push(g.primary);
      allItems.push(...g.extras);
    });
    return allItems
      .slice()
      .sort((a, b) =>
        a.periodYear !== b.periodYear
          ? a.periodYear - b.periodYear
          : a.periodMonth - b.periodMonth,
      )
      .map((item) => ({
        month: MONTH_NAMES[item.periodMonth - 1] ?? '',
        project: item.project.name,
        bonus: `GHS ${item.weightedAmount.toFixed(2)}`,
      }));
  });
}
