import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DAY_HEADERS, MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';
import { CalendarDay, CalendarMonth, CalendarYear, DatePickerView } from '@core/types/date.types';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { GridNavKey, focusGridSibling, getFocusableElements } from '@helpers/keyboard-nav.utils';

const GRID_NAV_KEYS: ReadonlySet<string> = new Set<GridNavKey>([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
]);

let nextDatePickerId = 0;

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
  public readonly openUpward = input<boolean>(false);
  /** Earliest date that can be picked; earlier months, years and days are disabled. */
  public readonly minDate = input<Date | null>(null);
  /** Latest date that can be picked; later months, years and days are disabled. */
  public readonly maxDate = input<Date | null>(null);

  public readonly selectedDateChange = output<Date | null>();

  protected readonly DAY_HEADERS = DAY_HEADERS;
  protected readonly isOpen = signal(false);
  protected readonly viewDate = signal(new Date());
  protected readonly view = signal<DatePickerView>('day');

  protected readonly panelId = `date-picker-panel-${nextDatePickerId++}`;

  protected readonly panelLabel = computed(() =>
    this.mode() === 'month' ? 'Select month' : 'Select date',
  );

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
          isDisabled: this.isMonthDisabled(year, monthIndex),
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
        isDisabled: this.isYearDisabled(value),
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
          isDisabled: this.isDayDisabled(dateTime),
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }

    return weeks;
  });

  private readonly _elementRef = inject(ElementRef);
  protected readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected readonly triggerButton = viewChild<ElementRef<HTMLButtonElement>>('triggerButton');

  constructor() {
    effect(() => {
      if (!this.isOpen()) return;
      const host = this.panel()?.nativeElement;
      if (!host) return;
      queueMicrotask(() => {
        const focusable = getFocusableElements(host);
        (focusable[0] ?? host).focus();
      });
    });
  }

  private isMonthDisabled(year: number, monthIndex: number): boolean {
    const key = year * 12 + monthIndex;
    const min = this.minDate();
    const max = this.maxDate();
    if (min && key < min.getFullYear() * 12 + min.getMonth()) return true;
    return !!max && key > max.getFullYear() * 12 + max.getMonth();
  }

  private isYearDisabled(year: number): boolean {
    const min = this.minDate();
    const max = this.maxDate();
    if (min && year < min.getFullYear()) return true;
    return !!max && year > max.getFullYear();
  }

  private isDayDisabled(dayTime: number): boolean {
    const min = this.minDate();
    const max = this.maxDate();
    if (min && dayTime < new Date(min.getFullYear(), min.getMonth(), min.getDate()).getTime()) {
      return true;
    }
    return !!max && dayTime > new Date(max.getFullYear(), max.getMonth(), max.getDate()).getTime();
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!this._elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.triggerButton()?.nativeElement.focus();
  }

  @HostListener('keydown.tab', ['$event'])
  protected onTabForward(event: Event): void {
    this.onTabKey(event, false);
  }

  @HostListener('keydown.shift.tab', ['$event'])
  protected onTabBackward(event: Event): void {
    this.onTabKey(event, true);
  }

  protected onTabKey(event: Event, shiftKey: boolean): void {
    if (!this.isOpen()) return;
    const host = this.panel()?.nativeElement;
    if (!host) return;

    const focusable = getFocusableElements(host);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable.at(-1)!;
    const active = document.activeElement;

    if (shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  protected onGridKeydown(event: KeyboardEvent, columns: number): void {
    if (!GRID_NAV_KEYS.has(event.key)) return;
    const container = event.currentTarget as HTMLElement;
    const current = event.target as HTMLElement;
    if (focusGridSibling(container, current, 'button', columns, event.key as GridNavKey)) {
      event.preventDefault();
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

  protected drillUp(): void {
    if (this.view() === 'day') this.view.set('month');
    else if (this.view() === 'month') this.view.set('year');
  }

  protected selectMonthDrill(month: CalendarMonth): void {
    if (month.isDisabled) return;
    const d = new Date(this.viewDate());
    d.setMonth(month.monthIndex);
    this.viewDate.set(d);
    this.view.set('day');
  }

  protected selectYearDrill(year: number): void {
    if (this.isYearDisabled(year)) return;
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
    if (day.isDisabled) return;
    const next = day.isSelected ? null : new Date(day.date);
    this.selectedDateChange.emit(next);
    this.isOpen.set(false);
    this.triggerButton()?.nativeElement.focus();
  }

  protected selectMonth(month: CalendarMonth): void {
    if (month.isDisabled) return;
    const next = month.isSelected
      ? null
      : new Date(this.viewDate().getFullYear(), month.monthIndex, 1);
    this.selectedDateChange.emit(next);
    this.isOpen.set(false);
    this.triggerButton()?.nativeElement.focus();
  }
}
