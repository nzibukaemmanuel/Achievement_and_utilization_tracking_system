import { TestBed } from '@angular/core/testing';
import { DatePickerComponent } from './date-picker.component';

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

      fixture.componentInstance['selectMonth']({ monthIndex: 3, name: 'Apr', isSelected: false });

      expect(emitted).toHaveLength(1);
      expect(emitted[0]?.getMonth()).toBe(3);
      expect(emitted[0]?.getFullYear()).toBe(2025);
    });

    it('emits null when deselecting the already-selected month', () => {
      const fixture = create();
      const emitted: (Date | null)[] = [];
      fixture.componentInstance.selectedDateChange.subscribe((d: Date | null) => emitted.push(d));

      fixture.componentInstance['selectMonth']({ monthIndex: 3, name: 'Apr', isSelected: true });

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
