import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import type { TableColumn } from '@core/types/table.types';
import type { MonthlyEarnedBonus } from '@core/types/bonus-scores.types';
import { MONTH_NAMES } from '@core/data/date.data';

@Component({
  selector: 'auts-employee-bonus-detail-modal',
  imports: [ButtonComponent, IconComponent, TableComponent],
  templateUrl: './employee-bonus-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
    role: 'dialog',
    'aria-modal': 'true',
  },
})
export class EmployeeBonusDetailModalComponent {
  public readonly entries = input.required<MonthlyEarnedBonus[]>();
  public readonly employeeName = input.required<string>();
  public readonly seniorityLevel = input.required<string>();
  public readonly piPeriodCode = input.required<string>();
  public readonly isFinance = input<boolean>(false);

  public readonly closed = output<void>();

  private readonly elementRef = inject(ElementRef<HTMLElement>);

  protected readonly initials = computed(() =>
    this.employeeName()
      .split(' ')
      .map((n) => n[0] ?? '')
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  protected readonly sortedEntries = computed(() =>
    [...this.entries()].sort(
      (a, b) => a.periodYear * 100 + a.periodMonth - (b.periodYear * 100 + b.periodMonth),
    ),
  );

  protected readonly columns = computed((): readonly TableColumn<MonthlyEarnedBonus>[] => [
    { header: 'Month', cell: (e) => this.monthName(e.periodMonth), colWidth: 'w-1/3' },
    this.isFinance()
      ? { header: 'Max Bonus', cell: (e) => e.maxBonus.toFixed(2), colWidth: 'w-1/3' }
      : { header: 'Bonus Amount', cell: (e) => e.amount.toFixed(2), colWidth: 'w-1/3' },
    {
      header: this.isFinance() ? 'Bonus Scores %' : 'Bonus Score %',
      cell: (e) => `${e.score.toFixed(2)}%`,
      colWidth: 'w-1/3',
    },
  ]);

  protected monthName(month: number): string {
    return MONTH_NAMES[month - 1] ?? '';
  }

  @HostListener('document:keydown.tab', ['$event'])
  protected trapFocus(event: Event): void {
    const ke = event as KeyboardEvent;
    const hostEl = this.elementRef.nativeElement as HTMLElement;
    const focusable = Array.from(
      hostEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null);

    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable.at(-1);
    if (ke.shiftKey) {
      if (document.activeElement === first) {
        ke.preventDefault();
        last?.focus();
      }
    } else if (document.activeElement === last) {
      ke.preventDefault();
      first.focus();
    }
  }
}
