import { TestBed } from '@angular/core/testing';
import { ClockItTabComponent } from './clock-it-tab.component';
import type { ClockItEntry } from '@resources/types/clock-it.types';

const makeEntry = (overrides: Partial<ClockItEntry> = {}): ClockItEntry => ({
  id: 'c-1',
  employeeName: 'Alice Boateng',
  employeeInitials: 'AB',
  projectName: 'Acme App',
  period: 'March-2025',
  ...overrides,
});

describe('ClockItTabComponent', () => {
  const create = (entries: ClockItEntry[] = []) => {
    const fixture = TestBed.createComponent(ClockItTabComponent);
    fixture.componentRef.setInput('allEntries', entries);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ClockItTabComponent] });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  describe('filteredEntries computed', () => {
    it('returns all entries when search query is empty', () => {
      const entries = [
        makeEntry(),
        makeEntry({ id: 'c-2', employeeName: 'Bob Mensah', employeeInitials: 'BM' }),
      ];
      const fixture = create(entries);
      expect(fixture.componentInstance['filteredEntries']()).toHaveLength(2);
    });

    it('filters entries by employee name (case-insensitive)', () => {
      const entries = [
        makeEntry({ employeeName: 'Alice Boateng' }),
        makeEntry({ id: 'c-2', employeeName: 'Bob Mensah', employeeInitials: 'BM' }),
      ];
      const fixture = create(entries);
      fixture.componentInstance['searchQuery'].set('alice');
      expect(fixture.componentInstance['filteredEntries']()).toHaveLength(1);
      expect(fixture.componentInstance['filteredEntries']()[0]?.employeeName).toBe('Alice Boateng');
    });
  });

  describe('onSearch()', () => {
    it('updates search query and resets pagination', () => {
      const entries = Array.from({ length: 15 }, (_, i) =>
        makeEntry({ id: `c-${i}`, employeeName: `Employee ${i}`, employeeInitials: 'EX' }),
      );
      const fixture = create(entries);
      fixture.componentInstance['pagination'].goTo(2);
      fixture.componentInstance['onSearch']('Employee 5');
      expect(fixture.componentInstance['searchQuery']()).toBe('Employee 5');
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('onProjectFilter()', () => {
    it('emits clockItProjectFilterChange and resets pagination', () => {
      const emitted: string[] = [];
      const fixture = create();
      fixture.componentInstance.clockItProjectFilterChange.subscribe((v: string) =>
        emitted.push(v),
      );

      fixture.componentInstance['onProjectFilter']('p-1');
      expect(emitted).toEqual(['p-1']);
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('onPeriodFilter()', () => {
    it('emits null when period is empty string', () => {
      const fixture = create();
      const emitted: ({ month: number; year: number } | null)[] = [];
      fixture.componentInstance.clockItPeriodFilterChange.subscribe((v) => emitted.push(v));

      fixture.componentInstance['onPeriodFilter']('');
      expect(emitted[0]).toBeNull();
    });

    it('parses "MonthName-Year" period string and emits month and year', () => {
      const fixture = create();
      const emitted: ({ month: number; year: number } | null)[] = [];
      fixture.componentInstance.clockItPeriodFilterChange.subscribe((v) => emitted.push(v));

      fixture.componentInstance['onPeriodFilter']('March-2025');
      expect(emitted[0]).toEqual({ month: 3, year: 2025 });
    });

    it('handles January (month 1)', () => {
      const fixture = create();
      const emitted: ({ month: number; year: number } | null)[] = [];
      fixture.componentInstance.clockItPeriodFilterChange.subscribe((v) => emitted.push(v));

      fixture.componentInstance['onPeriodFilter']('January-2025');
      expect(emitted[0]).toEqual({ month: 1, year: 2025 });
    });

    it('handles December (month 12)', () => {
      const fixture = create();
      const emitted: ({ month: number; year: number } | null)[] = [];
      fixture.componentInstance.clockItPeriodFilterChange.subscribe((v) => emitted.push(v));

      fixture.componentInstance['onPeriodFilter']('December-2025');
      expect(emitted[0]).toEqual({ month: 12, year: 2025 });
    });

    it('resets pagination on period filter change', () => {
      const entries = Array.from({ length: 15 }, (_, i) =>
        makeEntry({ id: `c-${i}`, employeeName: `Employee ${i}`, employeeInitials: 'EX' }),
      );
      const fixture = create(entries);
      fixture.componentInstance['pagination'].goTo(2);
      fixture.componentInstance['onPeriodFilter']('March-2025');
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('navigateToPage()', () => {
    it('navigates to a given page number', () => {
      const entries = Array.from({ length: 15 }, (_, i) =>
        makeEntry({ id: `c-${i}`, employeeName: `Employee ${i}`, employeeInitials: 'EX' }),
      );
      const fixture = create(entries);
      fixture.componentInstance['navigateToPage'](2);
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(2);
    });

    it('ignores ellipsis values', () => {
      const fixture = create([makeEntry()]);
      fixture.componentInstance['navigateToPage']('...');
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('getPageButtonClasses()', () => {
    it('returns active classes for current page', () => {
      const fixture = create([makeEntry()]);
      expect(fixture.componentInstance['getPageButtonClasses'](1)).toContain(
        'bg-brandDarkBlue-100',
      );
    });

    it('returns inactive classes for other pages', () => {
      const fixture = create([makeEntry()]);
      expect(fixture.componentInstance['getPageButtonClasses'](3)).toContain('bg-brandBase-50');
    });
  });
});
