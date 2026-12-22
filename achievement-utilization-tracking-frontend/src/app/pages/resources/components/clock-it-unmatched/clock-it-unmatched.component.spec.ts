import { signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ClockItUnmatchedService } from '@core/services/resources/clock-it-unmatched.service';
import type { ClockItUnmatchedRow } from '@core/types/clock-it.types';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { ClockItUnmatchedComponent } from './clock-it-unmatched.component';

const makeRow = (overrides: Partial<ClockItUnmatchedRow> = {}): ClockItUnmatchedRow => ({
  id: 'u-1',
  clockitEmployeeId: '4021',
  clockitProjectId: '88',
  projectName: 'Acme App',
  period: 'March-2026',
  reasonLabel: 'Employee not in AUTS',
  createdAt: '2 Dec 2026',
  ...overrides,
});

interface MockUnmatchedSvc {
  rows: WritableSignal<readonly ClockItUnmatchedRow[]>;
  loading: WritableSignal<boolean>;
  error: WritableSignal<string | null>;
  year: WritableSignal<string>;
  month: WritableSignal<string>;
  hasFilters: WritableSignal<boolean>;
  currentPage: WritableSignal<number>;
  pageSize: WritableSignal<number>;
  totalElements: WritableSignal<number>;
  totalPages: WritableSignal<number>;
  pageRangeEnd: WritableSignal<number>;
  pageNumbers: WritableSignal<(number | '...')[]>;
  load: ReturnType<typeof vi.fn>;
  setYear: ReturnType<typeof vi.fn>;
  setMonth: ReturnType<typeof vi.fn>;
  clearFilters: ReturnType<typeof vi.fn>;
  goToPage: ReturnType<typeof vi.fn>;
  nextPage: ReturnType<typeof vi.fn>;
  prevPage: ReturnType<typeof vi.fn>;
  setPageSize: ReturnType<typeof vi.fn>;
}

describe('ClockItUnmatchedComponent', () => {
  let svc: MockUnmatchedSvc;

  const create = (rows: ClockItUnmatchedRow[] = [], total = rows.length) => {
    svc.rows.set(rows);
    svc.totalElements.set(total);
    svc.pageRangeEnd.set(Math.min(rows.length, total));
    const fixture = TestBed.createComponent(ClockItUnmatchedComponent);
    fixture.detectChanges();
    return fixture;
  };

  const text = (fixture: { nativeElement: HTMLElement }) => fixture.nativeElement.textContent ?? '';
  /** The element with that test id. Typed as present so tests read it directly; absence is asserted with toBeNull. */
  const find = (fixture: { nativeElement: HTMLElement }, testId: string): HTMLElement =>
    fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement;
  const pressButtonIn = (fixture: { nativeElement: HTMLElement }, testId: string): void =>
    (find(fixture, testId).querySelector('button') as HTMLButtonElement).click();

  beforeEach(() => {
    svc = {
      rows: signal<readonly ClockItUnmatchedRow[]>([]),
      loading: signal(false),
      error: signal<string | null>(null),
      year: signal(''),
      month: signal(''),
      hasFilters: signal(false),
      currentPage: signal(1),
      pageSize: signal(10),
      totalElements: signal(0),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal<(number | '...')[]>([1]),
      load: vi.fn().mockResolvedValue(undefined),
      setYear: vi.fn(),
      setMonth: vi.fn(),
      clearFilters: vi.fn(),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
      setPageSize: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [ClockItUnmatchedComponent],
      providers: [provideRouter([])],
    });
    TestBed.overrideComponent(ClockItUnmatchedComponent, {
      set: { providers: [{ provide: ClockItUnmatchedService, useValue: svc }] },
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('loads the unmatched entries when it opens', () => {
    create();
    expect(svc.load).toHaveBeenCalledTimes(1);
  });

  describe('table', () => {
    it('shows the Clock-IT IDs, AUTS project, period, reason and creation date', () => {
      const fixture = create([makeRow()]);
      const headers = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(headers).toEqual([
        'Clock-IT Employee ID',
        'Clock-IT Project ID',
        'AUTS Project',
        'Period',
        'Reason',
        'Created',
      ]);
      const cells = Array.from(
        fixture.nativeElement.querySelectorAll('tbody tr:first-child td'),
      ).map((td) => (td as HTMLElement).textContent?.trim());
      expect(cells).toEqual([
        '4021',
        '88',
        'Acme App',
        'March-2026',
        'Employee not in AUTS',
        '2 Dec 2026',
      ]);
    });

    it('shows a dash for an AUTS project that was not found, with its reason', () => {
      const fixture = create([makeRow({ projectName: '—', reasonLabel: 'Project not in AUTS' })]);
      expect(text(fixture)).toContain('Project not in AUTS');
      const cells = Array.from(
        fixture.nativeElement.querySelectorAll('tbody tr:first-child td'),
      ).map((td) => (td as HTMLElement).textContent?.trim());
      expect(cells[2]).toBe('—');
    });

    it('lists the rows in the order the service holds them', () => {
      const fixture = create([
        makeRow({ id: 'a', clockitEmployeeId: '111', period: 'May-2026' }),
        makeRow({ id: 'b', clockitEmployeeId: '222', period: 'March-2026' }),
      ]);
      const firstCells = Array.from(
        fixture.nativeElement.querySelectorAll('tbody tr td:first-child'),
      ).map((td) => (td as HTMLElement).textContent?.trim());
      expect(firstCells).toEqual(['111', '222']);
    });
  });

  describe('states', () => {
    it('shows a spinner while loading the first time', () => {
      svc.loading.set(true);
      const fixture = create();
      expect(find(fixture, 'unmatched-loading')).toBeTruthy();
      expect(find(fixture, 'unmatched-table')).toBeNull();
    });

    it('keeps the table and shows a refreshing overlay while loading again', () => {
      svc.loading.set(true);
      const fixture = create([makeRow()]);
      expect(find(fixture, 'unmatched-table')).toBeTruthy();
      expect(find(fixture, 'unmatched-refreshing')).toBeTruthy();
      expect(find(fixture, 'unmatched-loading')).toBeNull();
    });

    it('shows the empty state when nothing is unmatched', () => {
      const fixture = create();
      expect(find(fixture, 'unmatched-empty')).toBeTruthy();
      expect(text(fixture)).toContain('No unmatched entries');
      expect(find(fixture, 'unmatched-table')).toBeNull();
    });

    it('says nothing matched the filters when the empty list is filtered', () => {
      svc.hasFilters.set(true);
      const fixture = create();
      expect(text(fixture)).toContain('No unmatched entries found');
      expect(text(fixture)).toContain('selected year and month');
    });

    it('shows the error with a way to try again instead of the table', () => {
      svc.error.set('Could not load the unmatched Clock-IT entries.');
      const fixture = create([makeRow()]);
      const error = find(fixture, 'unmatched-error');
      expect(error.textContent).toContain('Could not load the unmatched Clock-IT entries.');
      expect(error.getAttribute('role')).toBe('alert');
      expect(find(fixture, 'unmatched-table')).toBeNull();
      expect(find(fixture, 'unmatched-empty')).toBeNull();
    });

    it('loads again when Try again is pressed', () => {
      svc.error.set('Could not load the unmatched Clock-IT entries.');
      const fixture = create();
      svc.load.mockClear();
      pressButtonIn(fixture, 'unmatched-retry');
      expect(svc.load).toHaveBeenCalledTimes(1);
    });
  });

  describe('filters', () => {
    it('offers a year filter and a month filter', () => {
      const fixture = create();
      expect(find(fixture, 'unmatched-year')).toBeTruthy();
      expect(find(fixture, 'unmatched-month')).toBeTruthy();
    });

    it('lists the twelve months, as numbers the query takes', () => {
      const fixture = create();
      const options = fixture.componentInstance['monthOptions'];
      expect(options).toHaveLength(12);
      expect(options[2]).toEqual({ value: '3', label: 'March' });
    });

    it('refreshes the entries when a year is picked', () => {
      const fixture = create();
      const [year] = fixture.debugElement
        .queryAll(By.directive(DropdownFilterComponent))
        .map((d) => d.componentInstance as DropdownFilterComponent);
      year.selectedValue.set('2026');
      expect(svc.setYear).toHaveBeenCalledWith('2026');
    });

    it('refreshes the entries when a month is picked', () => {
      const fixture = create();
      const month = fixture.debugElement
        .queryAll(By.directive(DropdownFilterComponent))
        .map((d) => d.componentInstance as DropdownFilterComponent)[1];
      month.selectedValue.set('3');
      expect(svc.setMonth).toHaveBeenCalledWith('3');
    });

    it('shows the selected year and month in the filters', () => {
      svc.year.set('2025');
      svc.month.set('7');
      const fixture = create();
      const [year, month] = fixture.debugElement
        .queryAll(By.directive(DropdownFilterComponent))
        .map((d) => d.componentInstance as DropdownFilterComponent);
      expect(year.selectedValue()).toBe('2025');
      expect(month.selectedValue()).toBe('7');
    });

    it('hides Clear filters when no filter is picked', () => {
      const fixture = create();
      expect(find(fixture, 'unmatched-clear')).toBeNull();
    });

    it('shows Clear filters when a filter is picked, and clears them on press', () => {
      svc.hasFilters.set(true);
      const fixture = create();
      pressButtonIn(fixture, 'unmatched-clear');
      expect(svc.clearFilters).toHaveBeenCalledTimes(1);
    });
  });

  describe('pagination', () => {
    const paginationOf = (fixture: ReturnType<typeof create>): PaginationComponent =>
      fixture.debugElement.query(By.directive(PaginationComponent)).componentInstance;

    beforeEach(() => {
      svc.totalPages.set(3);
      svc.pageNumbers.set([1, 2, 3]);
      svc.pageSize.set(20);
    });

    it('does not show the pagination when everything fits on one page', () => {
      const fixture = create([makeRow()]);
      expect(text(fixture)).not.toContain('Showing');
    });

    it('shows which entries the current page covers out of the total', () => {
      svc.currentPage.set(2);
      svc.pageRangeEnd.set(40);
      const fixture = create([makeRow()], 45);
      svc.pageRangeEnd.set(40);
      fixture.detectChanges();
      expect(text(fixture).replace(/s+/g, ' ')).toContain('Showing 21 to 40 of 45');
    });

    it('goes to the next and the previous page from the pagination', () => {
      const fixture = create([makeRow()], 45);
      paginationOf(fixture).nextClicked.emit();
      paginationOf(fixture).prevClicked.emit();
      expect(svc.nextPage).toHaveBeenCalledTimes(1);
      expect(svc.prevPage).toHaveBeenCalledTimes(1);
    });

    it('goes to the page that was clicked', () => {
      const fixture = create([makeRow()], 45);
      paginationOf(fixture).pageClicked.emit(3);
      expect(svc.goToPage).toHaveBeenCalledWith(3);
    });

    it('changes the page size from the pagination', () => {
      const fixture = create([makeRow()], 45);
      paginationOf(fixture).pageSizeChanged.emit(50);
      expect(svc.setPageSize).toHaveBeenCalledWith(50);
    });
  });
});
