import { TestBed } from '@angular/core/testing';
import { DatePickerComponent } from './date-picker.component';

/** jsdom never computes real layout, so `offsetParent` is always null — stub it to simulate a rendered (visible) element. */
const stubVisible = (el: HTMLElement): void => {
  Object.defineProperty(el, 'offsetParent', { value: document.body, configurable: true });
};

describe('DatePickerComponent', () => {
  const create = (selectedDate: Date | null = null, mode: 'day' | 'month' = 'day') => {
    const fixture = TestBed.createComponent(DatePickerComponent);
    fixture.componentRef.setInput('selectedDate', selectedDate);
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DatePickerComponent] });
  });

  afterEach(() => vi.clearAllMocks());

  describe('label computed', () => {
    it('shows placeholder when no date is selected', () => {
      const fixture = create(null);
      expect(fixture.componentInstance['label']()).toBe('Select date');
    });

    it('shows custom placeholder when provided', () => {
      const fixture = TestBed.createComponent(DatePickerComponent);
      fixture.componentRef.setInput('selectedDate', null);
      fixture.componentRef.setInput('placeholder', 'Pick a date');
      fixture.detectChanges();
      expect(fixture.componentInstance['label']()).toBe('Pick a date');
    });

    it('formats a selected date in day mode', () => {
      const date = new Date(2025, 0, 15);
      const fixture = create(date, 'day');
      expect(fixture.componentInstance['label']()).toMatch(/Jan\s*15,?\s*2025/);
    });

    it('formats a selected date in month mode', () => {
      const date = new Date(2025, 2, 1);
      const fixture = create(date, 'month');
      expect(fixture.componentInstance['label']()).toBe('Mar 2025');
    });
  });

  describe('monthLabel computed', () => {
    it('returns the month name and year of the view date', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 3, 1));
      expect(fixture.componentInstance['monthLabel']()).toBe('April 2025');
    });
  });

  describe('yearLabel computed', () => {
    it('returns the year of the view date', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      expect(fixture.componentInstance['yearLabel']()).toBe('2025');
    });
  });

  describe('toggleOpen()', () => {
    it('opens the picker', () => {
      const fixture = create();
      fixture.componentInstance['toggleOpen']();
      expect(fixture.componentInstance['isOpen']()).toBe(true);
    });

    it('closes the picker when already open', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.componentInstance['toggleOpen']();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
    });

    it('resets viewDate to selectedDate when opening with a selected date', () => {
      const date = new Date(2024, 5, 15);
      const fixture = create(date);
      fixture.componentInstance['toggleOpen']();
      const vd = fixture.componentInstance['viewDate']();
      expect(vd.getFullYear()).toBe(2024);
      expect(vd.getMonth()).toBe(5);
    });

    it('resets viewDate to today when opening without a selected date', () => {
      const fixture = create(null);
      fixture.componentInstance['toggleOpen']();
      const vd = fixture.componentInstance['viewDate']();
      const today = new Date();
      expect(vd.getFullYear()).toBe(today.getFullYear());
    });
  });

  describe('drill navigation (view level)', () => {
    it('starts at day view and resets to day view whenever the picker opens', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['view']()).toBe('day');
      comp['view'].set('year');
      comp['toggleOpen']();
      expect(comp['view']()).toBe('day');
    });

    it('drillUp() moves from day to month, then from month to year', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['view'].set('day');
      comp['drillUp']();
      expect(comp['view']()).toBe('month');
      comp['drillUp']();
      expect(comp['view']()).toBe('year');
    });

    it('drillUp() does nothing further once at year view', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['view'].set('year');
      comp['drillUp']();
      expect(comp['view']()).toBe('year');
    });

    it('selectMonthDrill() updates viewDate to the chosen month and drops to day view without emitting', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const emitted: (Date | null)[] = [];
      comp.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));
      comp['viewDate'].set(new Date(2025, 0, 1));
      comp['view'].set('month');

      comp['selectMonthDrill']({
        monthIndex: 5,
        name: 'Jun',
        isSelected: false,
        isDisabled: false,
      });

      expect(comp['viewDate']().getMonth()).toBe(5);
      expect(comp['viewDate']().getFullYear()).toBe(2025);
      expect(comp['view']()).toBe('day');
      expect(emitted).toHaveLength(0);
    });

    it('selectYearDrill() updates viewDate to the chosen year and drops to month view without emitting', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const emitted: (Date | null)[] = [];
      comp.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));
      comp['viewDate'].set(new Date(2025, 3, 1));
      comp['view'].set('year');

      comp['selectYearDrill'](2030);

      expect(comp['viewDate']().getFullYear()).toBe(2030);
      expect(comp['viewDate']().getMonth()).toBe(3);
      expect(comp['view']()).toBe('month');
      expect(emitted).toHaveLength(0);
    });

    it('prevDecade / nextDecade shift viewDate by 10 years', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['viewDate'].set(new Date(2025, 0, 1));
      comp['prevDecade']();
      expect(comp['viewDate']().getFullYear()).toBe(2015);
      comp['nextDecade']();
      comp['nextDecade']();
      expect(comp['viewDate']().getFullYear()).toBe(2035);
    });
  });

  describe('panelHeight / isDayGrid computed', () => {
    it('reports isDayGrid true and 284.8px only for the day-mode day view', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['view'].set('day');
      expect(comp['isDayGrid']()).toBe(true);
      expect(comp['panelHeight']()).toBe(284.8);
    });

    it('reports 233px for the day-mode month (drilled) view', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['view'].set('month');
      expect(comp['isDayGrid']()).toBe(false);
      expect(comp['panelHeight']()).toBe(233);
    });

    it('reports 233px for the day-mode year (decade) view', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['view'].set('year');
      expect(comp['isDayGrid']()).toBe(false);
      expect(comp['panelHeight']()).toBe(233);
    });

    it('reports 233px for the standalone month mode regardless of view', () => {
      const fixture = TestBed.createComponent(DatePickerComponent);
      fixture.componentRef.setInput('mode', 'month');
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      expect(comp['isDayGrid']()).toBe(false);
      expect(comp['panelHeight']()).toBe(233);
    });
  });

  describe('calendarYearRows computed', () => {
    it('returns 3 rows of 4 years each (12 years total)', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const rows = fixture.componentInstance['calendarYearRows']();
      expect(rows).toHaveLength(3);
      expect(rows.every((r) => r.length === 4)).toBe(true);
    });

    it('spans one year before and one year after the decade', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const years = fixture.componentInstance['calendarYearRows']().flat();
      expect(years[0].value).toBe(2019);
      expect(years[years.length - 1].value).toBe(2030);
      expect(years[0].isCurrentDecade).toBe(false);
      expect(years[years.length - 1].isCurrentDecade).toBe(false);
    });

    it('marks the selected year as isSelected', () => {
      const date = new Date(2024, 0, 1);
      const fixture = create(date);
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const years = fixture.componentInstance['calendarYearRows']().flat();
      const selected = years.find((y) => y.isSelected);
      expect(selected?.value).toBe(2024);
    });
  });

  describe('decadeLabel / decadeStart computed', () => {
    it('computes the decade start as a floor to the nearest 10', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2027, 0, 1));
      expect(fixture.componentInstance['decadeStart']()).toBe(2020);
    });

    it('formats the decade label as a range', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2027, 0, 1));
      expect(fixture.componentInstance['decadeLabel']()).toBe('2020 - 2029');
    });
  });

  describe('prevMonth() / nextMonth()', () => {
    it('prevMonth decrements the month', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 5, 1));
      fixture.componentInstance['prevMonth']();
      expect(fixture.componentInstance['viewDate']().getMonth()).toBe(4);
    });

    it('nextMonth increments the month', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 5, 1));
      fixture.componentInstance['nextMonth']();
      expect(fixture.componentInstance['viewDate']().getMonth()).toBe(6);
    });

    it('prevMonth wraps from January to December of previous year', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      fixture.componentInstance['prevMonth']();
      expect(fixture.componentInstance['viewDate']().getMonth()).toBe(11);
      expect(fixture.componentInstance['viewDate']().getFullYear()).toBe(2024);
    });
  });

  describe('prevYear() / nextYear()', () => {
    it('prevYear decrements the year', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      fixture.componentInstance['prevYear']();
      expect(fixture.componentInstance['viewDate']().getFullYear()).toBe(2024);
    });

    it('nextYear increments the year', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      fixture.componentInstance['nextYear']();
      expect(fixture.componentInstance['viewDate']().getFullYear()).toBe(2026);
    });
  });

  describe('selectDay()', () => {
    it('emits the selected date and closes the picker', () => {
      const fixture = create();
      const emitted: (Date | null)[] = [];
      fixture.componentInstance.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));
      fixture.componentInstance['isOpen'].set(true);

      const date = new Date(2025, 0, 15);
      fixture.componentInstance['selectDay']({
        date,
        dayOfMonth: 15,
        isCurrentMonth: true,
        isSelected: false,
        isDisabled: false,
        isToday: false,
      });

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).not.toBeNull();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
    });

    it('emits null when clicking an already-selected day (deselect)', () => {
      const fixture = create();
      const emitted: (Date | null)[] = [];
      fixture.componentInstance.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));

      const date = new Date(2025, 0, 15);
      fixture.componentInstance['selectDay']({
        date,
        dayOfMonth: 15,
        isCurrentMonth: true,
        isSelected: true,
        isDisabled: false,
        isToday: false,
      });

      expect(emitted[0]).toBeNull();
    });
  });

  describe('selectMonth()', () => {
    it('emits a Date for the first of the selected month', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const emitted: (Date | null)[] = [];
      fixture.componentInstance.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));

      fixture.componentInstance['selectMonth']({
        monthIndex: 3,
        name: 'Apr',
        isSelected: false,
        isDisabled: false,
      });

      expect(emitted).toHaveLength(1);
      expect(emitted[0]?.getMonth()).toBe(3);
      expect(emitted[0]?.getFullYear()).toBe(2025);
    });

    it('emits null when deselecting the already-selected month', () => {
      const fixture = create();
      const emitted: (Date | null)[] = [];
      fixture.componentInstance.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));

      fixture.componentInstance['selectMonth']({
        monthIndex: 3,
        name: 'Apr',
        isSelected: true,
        isDisabled: false,
      });

      expect(emitted[0]).toBeNull();
    });
  });

  describe('calendarWeeks computed', () => {
    it('returns 6 weeks of calendar days', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      expect(fixture.componentInstance['calendarWeeks']()).toHaveLength(6);
    });

    it('each week has 7 days', () => {
      const fixture = create();
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      for (const week of fixture.componentInstance['calendarWeeks']()) {
        expect(week).toHaveLength(7);
      }
    });

    it('marks the selected date correctly', () => {
      const date = new Date(2025, 0, 15);
      const fixture = create(date);
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const allDays = fixture.componentInstance['calendarWeeks']().flat();
      const selectedDay = allDays.find((d) => d.isSelected);
      expect(selectedDay?.dayOfMonth).toBe(15);
    });
  });

  describe('calendarMonthRows computed', () => {
    it('returns 4 rows of 3 months each (12 months total)', () => {
      const fixture = create(null, 'month');
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const rows = fixture.componentInstance['calendarMonthRows']();
      expect(rows).toHaveLength(4);
      expect(rows.every((r) => r.length === 3)).toBe(true);
    });

    it('marks the selected month as isSelected', () => {
      const date = new Date(2025, 2, 1);
      const fixture = create(date, 'month');
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const allMonths = fixture.componentInstance['calendarMonthRows']().flat();
      const selected = allMonths.find((m) => m.isSelected);
      expect(selected?.monthIndex).toBe(2);
    });
  });

  describe('minDate / maxDate', () => {
    const monthPicker = (min: Date | null, max: Date | null) => {
      const fixture = create(null, 'month');
      fixture.componentRef.setInput('minDate', min);
      fixture.componentRef.setInput('maxDate', max);
      fixture.componentInstance['viewDate'].set(new Date(2026, 0, 1));
      fixture.detectChanges();
      return fixture;
    };
    const disabledMonths = (fixture: ReturnType<typeof monthPicker>) =>
      fixture.componentInstance['calendarMonthRows']()
        .flat()
        .filter((m) => m.isDisabled)
        .map((m) => m.monthIndex);

    it('disables no month without bounds', () => {
      expect(disabledMonths(monthPicker(null, null))).toEqual([]);
    });

    it('disables the months before minDate in the same year', () => {
      expect(disabledMonths(monthPicker(new Date(2026, 5, 1), null))).toEqual([0, 1, 2, 3, 4]);
    });

    it('keeps the minDate month itself selectable', () => {
      const months = monthPicker(new Date(2026, 5, 1), null)
        .componentInstance['calendarMonthRows']()
        .flat();
      expect(months[5].isDisabled).toBe(false);
    });

    it('disables the months after maxDate in the same year', () => {
      expect(disabledMonths(monthPicker(null, new Date(2026, 7, 31)))).toEqual([8, 9, 10, 11]);
    });

    it('disables every month of a year before minDate', () => {
      const fixture = monthPicker(new Date(2026, 5, 1), null);
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      expect(disabledMonths(fixture)).toHaveLength(12);
    });

    it('does not emit when a disabled month is clicked', () => {
      const fixture = monthPicker(new Date(2026, 5, 1), null);
      const emitted = vi.fn();
      fixture.componentInstance.selectedDateChange.subscribe(emitted);
      const march = fixture.componentInstance['calendarMonthRows']().flat()[2];
      fixture.componentInstance['selectMonth'](march);
      expect(emitted).not.toHaveBeenCalled();
    });

    it('still emits for an enabled month', () => {
      const fixture = monthPicker(new Date(2026, 5, 1), null);
      const emitted = vi.fn();
      fixture.componentInstance.selectedDateChange.subscribe(emitted);
      const august = fixture.componentInstance['calendarMonthRows']().flat()[7];
      fixture.componentInstance['selectMonth'](august);
      expect(emitted).toHaveBeenCalledWith(new Date(2026, 7, 1));
    });

    it('renders disabled month buttons in the open panel', () => {
      const fixture = monthPicker(new Date(2026, 5, 1), null);
      fixture.componentInstance['toggleOpen']();
      fixture.detectChanges();
      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll('ul button'),
      ) as HTMLButtonElement[];
      expect(buttons.slice(0, 5).every((b) => b.disabled)).toBe(true);
      expect(buttons.slice(5).every((b) => !b.disabled)).toBe(true);
    });

    it('disables years outside the range', () => {
      const fixture = create();
      fixture.componentRef.setInput('minDate', new Date(2024, 0, 1));
      fixture.componentRef.setInput('maxDate', new Date(2026, 0, 1));
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      const disabled = fixture.componentInstance['calendarYearRows']()
        .flat()
        .filter((y) => y.isDisabled)
        .map((y) => y.value);
      expect(disabled).toEqual([2019, 2020, 2021, 2022, 2023, 2027, 2028, 2029, 2030]);
    });

    it('does not drill into a disabled year', () => {
      const fixture = create();
      fixture.componentRef.setInput('minDate', new Date(2024, 0, 1));
      fixture.componentInstance['viewDate'].set(new Date(2025, 0, 1));
      fixture.componentInstance['view'].set('year');
      fixture.componentInstance['selectYearDrill'](2022);
      expect(fixture.componentInstance['view']()).toBe('year');
    });

    it('disables days before minDate and after maxDate in day mode', () => {
      const fixture = create();
      fixture.componentRef.setInput('minDate', new Date(2026, 5, 10));
      fixture.componentRef.setInput('maxDate', new Date(2026, 5, 20));
      fixture.componentInstance['viewDate'].set(new Date(2026, 5, 1));
      const june = fixture.componentInstance['calendarWeeks']()
        .flat()
        .filter((d) => d.isCurrentMonth);
      expect(june.filter((d) => !d.isDisabled).map((d) => d.dayOfMonth)).toEqual([
        10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
      ]);
    });

    it('does not emit when a disabled day is clicked', () => {
      const fixture = create();
      fixture.componentRef.setInput('minDate', new Date(2026, 5, 10));
      fixture.componentInstance['viewDate'].set(new Date(2026, 5, 1));
      const emitted = vi.fn();
      fixture.componentInstance.selectedDateChange.subscribe(emitted);
      const earlyDay = fixture.componentInstance['calendarWeeks']()
        .flat()
        .find((d) => d.isCurrentMonth && d.dayOfMonth === 5)!;
      fixture.componentInstance['selectDay'](earlyDay);
      expect(emitted).not.toHaveBeenCalled();
    });
  });

  describe('disabled', () => {
    it('toggleOpen() does not open the picker when disabled', () => {
      const fixture = create();
      fixture.componentRef.setInput('disabled', true);
      fixture.componentInstance['toggleOpen']();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
    });

    it('clearDate() does not emit when disabled', () => {
      const date = new Date(2025, 0, 15);
      const fixture = create(date);
      fixture.componentRef.setInput('disabled', true);
      const emitted: (Date | null)[] = [];
      fixture.componentInstance.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));

      const event = new MouseEvent('click');
      fixture.componentInstance['clearDate'](event);

      expect(emitted).toHaveLength(0);
    });

    it('toggleOpen() still works when not disabled', () => {
      const fixture = create();
      fixture.componentRef.setInput('disabled', false);
      fixture.componentInstance['toggleOpen']();
      expect(fixture.componentInstance['isOpen']()).toBe(true);
    });
  });

  describe('onEscape()', () => {
    it('closes the picker and returns focus to the trigger', () => {
      const fixture = create();
      const trigger = fixture.nativeElement.querySelector(
        '[aria-haspopup="dialog"]',
      ) as HTMLElement;
      trigger.focus();
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();

      fixture.componentInstance['onEscape']();

      expect(fixture.componentInstance['isOpen']()).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    it('does nothing when the picker is already closed', () => {
      const fixture = create();
      fixture.componentInstance['onEscape']();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
    });
  });

  describe('onTabKey() focus trap', () => {
    it('does nothing when the picker is closed', () => {
      const fixture = create();
      const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
      fixture.componentInstance['onTabKey'](event, false);
      expect(event.defaultPrevented).toBe(false);
    });

    it('wraps focus from the last to the first focusable element in the panel', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();

      const panel = fixture.nativeElement.querySelector('dialog') as HTMLElement;
      const buttons = Array.from(panel.querySelectorAll('button')) as HTMLElement[];
      buttons.forEach(stubVisible);
      const last = buttons[buttons.length - 1];
      last.focus();

      const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
      fixture.componentInstance['onTabKey'](event, false);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('wraps focus from the first to the last focusable element on shift+tab', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();

      const panel = fixture.nativeElement.querySelector('dialog') as HTMLElement;
      const buttons = Array.from(panel.querySelectorAll('button')) as HTMLElement[];
      buttons.forEach(stubVisible);
      buttons[0].focus();

      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true });
      fixture.componentInstance['onTabKey'](event, true);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    });
  });

  describe('onGridKeydown()', () => {
    it('moves focus within the day grid (7 columns) with ArrowRight/ArrowDown', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();

      const grid = fixture.nativeElement.querySelector('ul.grid-cols-7.grid-rows-6') as HTMLElement;
      const cells = Array.from(grid.querySelectorAll('button')) as HTMLElement[];
      cells.forEach(stubVisible);
      cells[0].focus();

      const rightEvent = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
      Object.defineProperty(rightEvent, 'currentTarget', { value: grid });
      Object.defineProperty(rightEvent, 'target', { value: cells[0] });
      fixture.componentInstance['onGridKeydown'](rightEvent, 7);

      expect(rightEvent.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(cells[1]);

      const downEvent = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
      Object.defineProperty(downEvent, 'currentTarget', { value: grid });
      Object.defineProperty(downEvent, 'target', { value: cells[1] });
      fixture.componentInstance['onGridKeydown'](downEvent, 7);

      expect(downEvent.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(cells[8]);
    });

    it('ignores non-navigation keys', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      fixture.detectChanges();

      const grid = fixture.nativeElement.querySelector('ul.grid-cols-7.grid-rows-6') as HTMLElement;
      const cells = Array.from(grid.querySelectorAll('button')) as HTMLElement[];
      cells.forEach(stubVisible);
      cells[0].focus();

      const event = new KeyboardEvent('keydown', { key: 'a', cancelable: true });
      Object.defineProperty(event, 'currentTarget', { value: grid });
      Object.defineProperty(event, 'target', { value: cells[0] });
      fixture.componentInstance['onGridKeydown'](event, 7);

      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(cells[0]);
    });
  });

  describe('onDocumentClick()', () => {
    it('closes the picker when clicking outside', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      const outside = document.createElement('div');
      document.body.appendChild(outside);
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: outside, writable: false });
      fixture.componentInstance['onDocumentClick'](event);
      expect(fixture.componentInstance['isOpen']()).toBe(false);
      outside.remove();
    });

    it('closes picker via DOM event dispatch (covers host listener handler)', () => {
      const fixture = create();
      fixture.componentInstance['isOpen'].set(true);
      const outside = document.createElement('div');
      document.body.appendChild(outside);
      outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance['isOpen']()).toBe(false);
      outside.remove();
    });
  });
});
