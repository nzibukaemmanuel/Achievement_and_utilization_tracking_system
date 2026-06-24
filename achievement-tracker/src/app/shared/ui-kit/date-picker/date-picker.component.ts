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
import { CalendarDay, CalendarMonth } from '@core/types/date.types';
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

  public readonly selectedDateChange = output<Date | null>();

  protected readonly DAY_HEADERS = DAY_HEADERS;
  protected readonly isOpen = signal(false);
  protected readonly viewDate = signal(new Date());
  protected readonly searchText = signal('');

  protected readonly yearLabel = computed(() => `${this.viewDate().getFullYear()}`);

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

  private readonly elementRef = inject(ElementRef);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  protected toggleOpen(): void {
    if (!this.isOpen()) {
      const current = this.selectedDate();
      this.viewDate.set(current ? new Date(current) : new Date());
      this.searchText.set('');
    }
    this.isOpen.update((v) => !v);
  }

  protected clearDate(event: Event): void {
    event.stopPropagation();
    this.selectedDateChange.emit(null);
  }

  protected onSearchInput(value: string): void {
    this.searchText.set(value);
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      this.viewDate.set(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter') return;
    const parsed = new Date(this.searchText());
    if (isNaN(parsed.getTime())) return;
    this.selectedDateChange.emit(parsed);
    this.searchText.set('');
    this.isOpen.set(false);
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
