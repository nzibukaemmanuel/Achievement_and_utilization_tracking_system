import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DAY_HEADERS, MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';
import { CalendarDay, CalendarMonth, CalendarYear, DatePickerView } from '@core/types/date.types';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-date-picker',
  imports: [IconComponent],
  templateUrl: './date-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-fit' },
})
export class DatePickerComponent {
  public readonly placeholder = input<string>('Select date');
  public readonly selectedDate = input<Date | null>(null);
  public readonly mode = input<'day' | 'month'>('day');
  public readonly hasError = input<boolean>(false);
  public readonly disabled = input<boolean>(false);

  public readonly selectedDateChange = output<Date | null>();

  protected readonly DAY_HEADERS = DAY_HEADERS;
  protected readonly isOpen = signal(false);
  protected readonly viewDate = signal(new Date());
  protected readonly view = signal<DatePickerView>('day');

  protected readonly yearLabel = computed(() => `${this.viewDate().getFullYear()}`);

  protected readonly decadeStart = computed(
    () => Math.floor(this.viewDate().getFullYear() / 10) * 10,
  );

  protected readonly decadeLabel = computed(
    () => `${this.decadeStart()} - ${this.decadeStart() + 9}`,
  );

  protected readonly isDayGrid = computed(() => this.mode() === 'day' && this.view() === 'day');

  protected readonly panelHeight = computed(() => (this.isDayGrid() ? 284.8 : 233));

  protected readonly monthLabel = computed(() => {
    const d = this.viewDate();
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  });

  protected readonly label = computed(() => {
    const d = this.selectedDate();
    if (!d) return this.placeholder();
    if (this.mode() === 'month') {
      return `${MONTH_SHORT_NAMES[d.getMonth()]} ${d.getFullYear()}`;
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  });

  protected readonly calendarMonthRows = computed((): CalendarMonth[][] => {
    const year = this.viewDate().getFullYear();
    const selected = this.selectedDate();
    const rows: CalendarMonth[][] = [];

    for (let row = 0; row < 4; row++) {
      const rowItems: CalendarMonth[] = [];
      for (let col = 0; col < 3; col++) {
        const monthIndex = row * 3 + col;
        rowItems.push({
          monthIndex,
          name: MONTH_SHORT_NAMES[monthIndex],
          isSelected:
            selected !== null &&
            selected.getFullYear() === year &&
            selected.getMonth() === monthIndex,
        });
      }
      rows.push(rowItems);
    }

    return rows;
  });

  protected readonly calendarYearRows = computed((): CalendarYear[][] => {
    const decadeStart = this.decadeStart();
    const selected = this.selectedDate();
    const years: CalendarYear[] = [];

    for (let i = -1; i <= 10; i++) {
      const value = decadeStart + i;
      years.push({
        value,
        isSelected: selected !== null && selected.getFullYear() === value,
        isCurrentDecade: value >= decadeStart && value <= decadeStart + 9,
      });
    }

    const rows: CalendarYear[][] = [];
    for (let row = 0; row < 3; row++) {
      rows.push(years.slice(row * 4, row * 4 + 4));
    }
    return rows;
  });

  protected readonly calendarWeeks = computed((): CalendarDay[][] => {
    const viewDate = this.viewDate();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstOfMonth = new Date(year, month, 1);
    const start = new Date(firstOfMonth);
    start.setDate(start.getDate() - firstOfMonth.getDay());

    const todayTime = new Date(new Date().setHours(0, 0, 0, 0)).getTime();

    const selected = this.selectedDate();
    const selectedTime = selected
      ? new Date(selected.getFullYear(), selected.getMonth(), selected.getDate()).getTime()
      : null;

    const weeks: CalendarDay[][] = [];
    const cursor = new Date(start);

    for (let w = 0; w < 6; w++) {
      const week: CalendarDay[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(cursor);
        const dateTime = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
        week.push({
          date,
          dayOfMonth: date.getDate(),
          isCurrentMonth: date.getMonth() === month,
          isSelected: selectedTime !== null && dateTime === selectedTime,
          isToday: dateTime === todayTime,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }

    return weeks;
  });

  private readonly _elementRef = inject(ElementRef);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!this._elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  protected toggleOpen(): void {
    if (this.disabled()) return;
    if (!this.isOpen()) {
      const current = this.selectedDate();
      this.viewDate.set(current ? new Date(current) : new Date());
      this.view.set('day');
    }
    this.isOpen.update((v) => !v);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.toggleOpen();
  }

  protected drillUp(): void {
    if (this.view() === 'day') this.view.set('month');
    else if (this.view() === 'month') this.view.set('year');
  }

  protected selectMonthDrill(month: CalendarMonth): void {
    const d = new Date(this.viewDate());
    d.setMonth(month.monthIndex);
    this.viewDate.set(d);
    this.view.set('day');
  }

  protected selectYearDrill(year: number): void {
    const d = new Date(this.viewDate());
    d.setFullYear(year);
    this.viewDate.set(d);
    this.view.set('month');
  }

  protected prevDecade(): void {
    const d = new Date(this.viewDate());
    d.setFullYear(d.getFullYear() - 10);
    this.viewDate.set(d);
  }

  protected nextDecade(): void {
    const d = new Date(this.viewDate());
    d.setFullYear(d.getFullYear() + 10);
    this.viewDate.set(d);
  }

  protected clearDate(event: Event): void {
    event.stopPropagation();
    if (this.disabled()) return;
    this.selectedDateChange.emit(null);
  }

  protected prevMonth(): void {
    const d = new Date(this.viewDate());
    d.setMonth(d.getMonth() - 1);
    this.viewDate.set(d);
  }

  protected nextMonth(): void {
    const d = new Date(this.viewDate());
    d.setMonth(d.getMonth() + 1);
    this.viewDate.set(d);
  }

  protected prevYear(): void {
    const d = new Date(this.viewDate());
    d.setFullYear(d.getFullYear() - 1);
    this.viewDate.set(d);
  }

  protected nextYear(): void {
    const d = new Date(this.viewDate());
    d.setFullYear(d.getFullYear() + 1);
    this.viewDate.set(d);
  }

  protected selectDay(day: CalendarDay): void {
    const next = day.isSelected ? null : new Date(day.date);
    this.selectedDateChange.emit(next);
    this.isOpen.set(false);
  }

  protected selectMonth(month: CalendarMonth): void {
    const next = month.isSelected
      ? null
      : new Date(this.viewDate().getFullYear(), month.monthIndex, 1);
    this.selectedDateChange.emit(next);
    this.isOpen.set(false);
  }
}
