import { DebugElement, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { Apollo } from 'apollo-angular';
import { Subject, of, throwError } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BonusSkippedRowsPageComponent } from './bonus-skipped-rows-page.component';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import type { BonusComputeSkip } from '@core/types/bonus-calculator.types';

const skip = (overrides: Partial<BonusComputeSkip> = {}): BonusComputeSkip => ({
  id: 's-1',
  employee: { id: 'e-1', fullName: 'Afenyo Markin' },
  project: { id: 'p-1', name: 'PMS' },
  periodMonth: 6,
  periodYear: 2026,
  reason: 'NO_CLOCKIT_HOURS',
  detail: null,
  ...overrides,
});

/** Lets the store's loading promises finish, then renders the result. */
const settle = async (fixture: { detectChanges: () => void }): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
};

describe('BonusSkippedRowsPageComponent', () => {
  const skips = signal<BonusComputeSkip[]>([]);
  const loadSkips = vi.fn(async () => undefined);
  const getById = vi.fn();
  const mutate = vi.fn();
  const query = vi.fn();
  const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };

  const create = async (
    bonusPeriodId: string | null = 'bp-1',
    queryParams: Record<string, string> = {},
  ) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(bonusPeriodId ? { bonusPeriodId } : {}),
              queryParams,
            },
          },
        },
        { provide: BonusCalculatorService, useValue: { skips, loadSkips } },
        { provide: BonusPeriodService, useValue: { getById } },
        { provide: Apollo, useValue: { mutate, query } },
        { provide: ToastService, useValue: toast },
      ],
    });
    const fixture = TestBed.createComponent(BonusSkippedRowsPageComponent);
    fixture.detectChanges();
    await settle(fixture);
    return fixture;
  };
  const root = (fixture: { nativeElement: unknown }) => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    skips.set([]);
    loadSkips.mockClear();
    getById.mockReset();
    mutate.mockReset();
    mutate.mockReturnValue(of({ data: null }));
    query.mockReset();
    toast.success.mockReset();
    toast.error.mockReset();
    toast.info.mockReset();
    getById.mockResolvedValue({
      id: 'bp-1',
      code: 'BP-26.3',
      startDate: '2026-06-01',
      endDate: '2026-08-31',
      piPeriod: { id: 'pi-1' },
    });
  });

  it('loads the skipped rows of the period in the address', async () => {
    await create('bp-2');

    expect(loadSkips).toHaveBeenCalledWith('bp-2');
  });

  it('goes back to the Bonus Calculator when the address names no period', async () => {
    const router = { navigate: vi.fn() };
    TestBed.overrideProvider(Router, { useValue: router });
    await create(null);

    expect(loadSkips).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/bonus-calculator']);
  });

  it('shows the heading, the period code and the explanation', async () => {
    const fixture = await create();
    const text = root(fixture).textContent ?? '';

    expect(text).toContain('Skipped from the calculation');
    expect(root(fixture).querySelector('[data-testid="period-code"]')?.textContent).toContain(
      'BP-26.3',
    );
    expect(text).toContain('These rows were left out of the last calculation.');
  });

  it('links back to the Bonus Calculator', async () => {
    const fixture = await create();
    const back = Array.from(root(fixture).querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Back to Bonus Calculation'),
    );

    expect(back).toBeTruthy();
  });

  describe('going back', () => {
    const backButton = (fixture: Awaited<ReturnType<typeof create>>) =>
      fixture.debugElement
        .queryAll(By.directive(ButtonComponent))
        .map((d) => d.componentInstance as ButtonComponent)
        .find((button) => button.label() === 'Back to Bonus Calculation');

    it('hands back the view and filters the Bonus Calculation page was showing', async () => {
      const shown = { bonusPeriodId: 'bp-1', staffingView: 'BONUS_SCORES', search: 'linda' };
      const fixture = await create('bp-1', shown);

      expect(backButton(fixture)?.link()).toBe('/bonus-calculator');
      expect(backButton(fixture)?.linkQueryParams()).toEqual(shown);
    });

    it('hands back nothing when the page was opened directly', async () => {
      const fixture = await create();

      expect(backButton(fixture)?.linkQueryParams()).toEqual({});
    });
  });

  it('keeps the employee search and the billability filter', async () => {
    const fixture = await create();

    expect(root(fixture).querySelector('auts-search-bar')).toBeTruthy();
    expect(root(fixture).querySelector('auts-dropdown-filter')).toBeTruthy();
    expect(root(fixture).querySelector('input')?.getAttribute('placeholder')).toBe(
      'Search by employee name',
    );
  });

  it('does not repeat the row count that the pagination already gives', async () => {
    skips.set([skip({ id: 's-1' }), skip({ id: 's-2' })]);
    const fixture = await create();

    expect(root(fixture).querySelector('[data-testid="row-count"]')).toBeNull();
    expect(root(fixture).textContent).not.toContain('skipped rows');
  });

  it('scrolls with the page only, not inside the table', async () => {
    skips.set([skip({ id: 's-1' }), skip({ id: 's-2' })]);
    const fixture = await create();

    expect(root(fixture).querySelector('auts-table .overflow-auto')).toBeNull();
    expect(root(fixture).querySelector('auts-table [class*="max-h-"]')).toBeNull();
  });

  it('shows a spinner while the rows load', async () => {
    let finish: () => void = () => undefined;
    loadSkips.mockImplementationOnce(
      () => new Promise<undefined>((r) => (finish = () => r(undefined))),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ bonusPeriodId: 'bp-1' }) } },
        },
        { provide: BonusCalculatorService, useValue: { skips, loadSkips } },
        { provide: BonusPeriodService, useValue: { getById } },
        { provide: Apollo, useValue: { mutate, query } },
        { provide: ToastService, useValue: toast },
      ],
    });
    const fixture = TestBed.createComponent(BonusSkippedRowsPageComponent);
    fixture.detectChanges();

    expect(root(fixture).querySelector('auts-spinner')).toBeTruthy();
    finish();
    await settle(fixture);
    expect(root(fixture).querySelector('auts-spinner')).toBeNull();
  });

  describe('table', () => {
    const rowsOf = (fixture: { nativeElement: unknown }) =>
      Array.from(root(fixture).querySelectorAll('tbody tr')).map((row) =>
        Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim() ?? ''),
      );
    const headersOf = (fixture: { nativeElement: unknown }) =>
      Array.from(root(fixture).querySelectorAll('thead th')).map((h) => h.textContent?.trim());

    it('shows the skipped rows in the shared table instead of cards', async () => {
      skips.set([skip()]);
      const fixture = await create();

      expect(root(fixture).querySelector('auts-table table')).toBeTruthy();
      expect(root(fixture).querySelector('ul')).toBeNull();
    });

    it('has a column for the employee, project, reason and dates, and none for actions', async () => {
      skips.set([skip()]);
      const fixture = await create();

      expect(headersOf(fixture)).toEqual(['Employee', 'Project', 'Reason', 'Dates']);
    });

    it('shows one row per employee, project, reason and detail', async () => {
      skips.set([
        skip({ id: 's-1', periodMonth: 6 }),
        skip({ id: 's-2', periodMonth: 7 }),
        skip({ id: 's-3', employee: { id: 'e-2', fullName: 'Bismark Kadogbe' } }),
        skip({ id: 's-4', reason: 'BILLABILITY_NOT_SET' }),
      ]);
      const fixture = await create();

      expect(rowsOf(fixture)).toHaveLength(3);
    });

    it('fills each cell from the skipped row', async () => {
      skips.set([skip({ reason: 'POSITION_NOT_ELIGIBLE', detail: 'Tester' })]);
      const fixture = await create();
      const [employee, project, reason, dates] = rowsOf(fixture)[0];

      expect(employee).toBe('Afenyo Markin');
      expect(project).toBe('PMS');
      expect(reason).toContain('Position is not eligible for the bonus');
      expect(reason).toContain('Position: Tester');
      expect(dates).toBe('06/2026');
    });

    it('shows the first and last skipped month as MM/YYYY - MM/YYYY', async () => {
      skips.set([
        skip({ id: 's-1', periodMonth: 8 }),
        skip({ id: 's-2', periodMonth: 6 }),
        skip({ id: 's-3', periodMonth: 7 }),
        skip({ id: 's-4', periodMonth: 6 }),
      ]);
      const fixture = await create();

      expect(rowsOf(fixture)[0][3]).toBe('06/2026 - 08/2026');
    });

    it('shows a dash for the dates when the whole project was skipped', async () => {
      skips.set([
        skip({ id: 's-1', reason: 'NO_TARGET_ACHIEVEMENT', periodMonth: null, periodYear: null }),
        skip({ id: 's-2', reason: 'POSITION_NOT_ELIGIBLE', detail: 'Tester' }),
      ]);
      const fixture = await create();

      expect(rowsOf(fixture).map((row) => row[3])).toContain('—');
    });

    it('shows the position, level or billability value next to the reason', async () => {
      skips.set([
        skip({ id: 's-1', reason: 'POSITION_NOT_ELIGIBLE', detail: 'Tester' }),
        skip({
          id: 's-2',
          reason: 'LEVEL_AMOUNT_MISSING',
          detail: 'Expert',
          employee: { id: 'e-2', fullName: 'B' },
        }),
      ]);
      const fixture = await create();
      const details = Array.from(
        root(fixture).querySelectorAll('[data-testid="reason-detail"]'),
      ).map((d) => d.textContent?.trim());

      expect(details).toEqual(['(Position: Tester)', '(Level: Expert)']);
    });

    it('shows the capacity total next to the over 100% capacity label, with its hint', async () => {
      skips.set([skip({ reason: 'CAPACITY_OVER_100', detail: '160%' })]);
      const fixture = await create();
      const text = root(fixture).textContent ?? '';

      expect(text).toContain('Over 100% capacity');
      expect(root(fixture).querySelector('[data-testid="reason-detail"]')?.textContent).toBe(
        '(160%)',
      );
      expect(text).toContain(
        'This person is over 100% across projects this month. Fix the capacities in RMS, then recalculate.',
      );
      expect(text).toContain('Afenyo Markin');
      expect(text).toContain('PMS');
      expect(text).toContain('06/2026');
    });

    it('shows nothing next to a reason that has no detail', async () => {
      skips.set([skip({ reason: 'NO_CLOCKIT_HOURS', detail: null })]);
      const fixture = await create();

      expect(root(fixture).querySelector('[data-testid="reason-detail"]')).toBeNull();
    });

    it('shows the reason in red with its hint underneath', async () => {
      skips.set([skip({ reason: 'NO_CLOCKIT_HOURS' })]);
      const fixture = await create();
      const [label, hint] = Array.from(root(fixture).querySelectorAll('tbody td:nth-child(3) p'));

      expect(label.textContent).toContain('No Clock-IT hours logged');
      expect(label.classList.contains('text-red-700')).toBe(true);
      expect(hint.textContent?.trim().length).toBeGreaterThan(0);
    });

    it('scrolls sideways on a narrow screen', async () => {
      skips.set([skip()]);
      const fixture = await create();
      const table = root(fixture).querySelector('auts-table table');

      expect(table?.classList.contains('min-w-[60rem]')).toBe(true);
    });

    it('filters the rows by employee name', async () => {
      skips.set([
        skip({ id: 's-1', employee: { id: 'e-1', fullName: 'Afenyo Markin' } }),
        skip({ id: 's-2', employee: { id: 'e-2', fullName: 'Bismark Kadogbe' } }),
      ]);
      const fixture = await create();
      fixture.componentInstance['store'].setSearch('bismark');
      fixture.detectChanges();

      expect(rowsOf(fixture).map((row) => row[0])).toEqual(['Bismark Kadogbe']);
    });

    it('filters the rows by billability status', async () => {
      skips.set([
        skip({ id: 's-1', reason: 'NO_CLOCKIT_HOURS' }),
        skip({ id: 's-2', reason: 'BILLABILITY_NOT_SET', employee: { id: 'e-2', fullName: 'B' } }),
      ]);
      const fixture = await create();
      fixture.componentInstance['store'].setBillability('BILLABILITY_NOT_SET');
      fixture.detectChanges();

      expect(rowsOf(fixture)).toHaveLength(1);
      expect(rowsOf(fixture)[0][2]).toContain('Billability is not set');
    });

    it('offers only Not Set and Not recognised in the billability filter', async () => {
      skips.set([skip()]);
      const fixture = await create();
      const dropdown = fixture.debugElement.query(By.directive(DropdownFilterComponent))
        .componentInstance as DropdownFilterComponent;

      expect(dropdown.options().map((option) => option.label)).toEqual([
        'Not Set',
        'Not recognised',
      ]);
    });

    it('shows only the rows skipped for the chosen billability reason', async () => {
      skips.set([
        skip({ id: 's-1', reason: 'BILLABILITY_NOT_SET', employee: { id: 'e-1', fullName: 'A' } }),
        skip({ id: 's-2', reason: 'BILLABILITY_UNKNOWN', employee: { id: 'e-2', fullName: 'B' } }),
        skip({ id: 's-3', reason: 'NO_CLOCKIT_HOURS', employee: { id: 'e-3', fullName: 'C' } }),
      ]);
      const fixture = await create();
      fixture.componentInstance['store'].setBillability('BILLABILITY_UNKNOWN');
      fixture.detectChanges();

      expect(rowsOf(fixture).map((row) => row[0])).toEqual(['B']);
    });

    it('says no skipped rows match when the search or filter matches nothing', async () => {
      skips.set([skip()]);
      const fixture = await create();
      fixture.componentInstance['store'].setSearch('zzz');
      fixture.detectChanges();

      expect(root(fixture).textContent).toContain('No skipped rows match.');
    });

    it('says nothing was skipped when the period has no skipped rows', async () => {
      const fixture = await create();

      expect(root(fixture).textContent).toContain('No rows were skipped in this period.');
      expect(root(fixture).textContent).not.toContain('No skipped rows match.');
    });
  });

  describe('tabs', () => {
    const tabsOf = (fixture: { nativeElement: unknown }) =>
      Array.from(root(fixture).querySelectorAll('[role="tab"]')).map((tab) =>
        tab.textContent?.trim(),
      );
    const tabButton = (fixture: { nativeElement: unknown }, label: string) =>
      Array.from(root(fixture).querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((tab) =>
        tab.textContent?.includes(label),
      );
    const headersOf = (fixture: { nativeElement: unknown }) =>
      Array.from(root(fixture).querySelectorAll('thead th')).map((h) => h.textContent?.trim());
    const mixed = () =>
      skips.set([
        skip({ id: 's-1', reason: 'NO_CLOCKIT_HOURS' }),
        skip({
          id: 's-2',
          reason: 'NO_CLOCKIT_HOURS',
          employee: { id: 'e-2', fullName: 'Ama Boateng' },
        }),
        skip({
          id: 's-3',
          reason: 'NO_SENIORITY_LEVEL',
          employee: { id: 'e-3', fullName: 'Kojo Mensah' },
          periodMonth: null,
          periodYear: null,
        }),
      ]);

    it('has an all tab and a tab for each reason that has rows, with counts', async () => {
      mixed();
      const fixture = await create();

      expect(tabsOf(fixture)).toEqual([
        'All (3)',
        'No Clock-IT hours (2)',
        'No seniority level (1)',
      ]);
    });

    it('has no tabs when nothing was skipped', async () => {
      const fixture = await create();

      expect(root(fixture).querySelector('[data-testid="reason-tabs"]')).toBeNull();
    });

    it('lists every row on the all tab', async () => {
      mixed();
      const fixture = await create();

      expect(root(fixture).querySelectorAll('tbody tr')).toHaveLength(3);
      expect(headersOf(fixture)).toContain('Reason');
    });

    it('lists only the rows of the chosen reason and drops the Reason column', async () => {
      mixed();
      const fixture = await create();
      tabButton(fixture, 'No seniority level')?.click();
      fixture.detectChanges();

      expect(root(fixture).querySelectorAll('tbody tr')).toHaveLength(1);
      expect(headersOf(fixture)).toEqual(['Employee', 'Project']);
    });

    it('says what to do about the rows of a reason tab', async () => {
      mixed();
      const fixture = await create();
      expect(root(fixture).querySelector('[data-testid="tab-hint"]')).toBeNull();
      tabButton(fixture, 'No seniority level')?.click();
      fixture.detectChanges();

      expect(root(fixture).querySelector('[data-testid="tab-hint"]')?.textContent).toContain(
        'Resource Management',
      );
    });

    it('shows the hint in the warning colour so it is easy to read', async () => {
      mixed();
      const fixture = await create();
      tabButton(fixture, 'No Clock-IT hours')?.click();
      fixture.detectChanges();

      const hint = root(fixture).querySelector('[data-testid="tab-hint"]');
      expect(hint?.textContent).toContain('Sync the missing Clock-IT data, then calculate again.');
      expect(hint?.textContent).not.toContain('this employee');
      expect(hint?.className).toContain('text-brandWarning-700');
    });
  });

  describe('re-sync button', () => {
    const buttonOf = (fixture: { nativeElement: unknown }) =>
      root(fixture).querySelector<HTMLButtonElement>('[data-testid="resync-tab"] button');
    const click = (fixture: { detectChanges: () => void }, button: HTMLButtonElement | null) => {
      button?.click();
      fixture.detectChanges();
    };
    const clockIt = (overrides: Partial<BonusComputeSkip> = {}) =>
      skip({ reason: 'NO_CLOCKIT_HOURS', ...overrides });

    it('sits at the top of the page, not in the table', async () => {
      skips.set([clockIt()]);
      const fixture = await create();

      expect(buttonOf(fixture)?.textContent).toContain('Re-sync');
      expect(root(fixture).querySelector('tbody button')).toBeNull();
    });

    it('is not offered when no row can be fixed by a Clock-IT sync', async () => {
      skips.set([skip({ reason: 'NO_TARGET_ACHIEVEMENT', periodMonth: null, periodYear: null })]);
      const fixture = await create();

      expect(buttonOf(fixture)).toBeNull();
    });

    it('is not offered on a tab a Clock-IT sync cannot fix', async () => {
      skips.set([
        clockIt(),
        skip({ id: 's-2', reason: 'NO_SENIORITY_LEVEL', periodMonth: null, periodYear: null }),
      ]);
      const fixture = await create();
      expect(buttonOf(fixture)).toBeTruthy();
      Array.from(root(fixture).querySelectorAll<HTMLButtonElement>('[role="tab"]'))
        .find((tab) => tab.textContent?.includes('No seniority level'))
        ?.click();
      fixture.detectChanges();

      expect(buttonOf(fixture)).toBeNull();
    });

    it('syncs one range covering the months of every fixable row', async () => {
      skips.set([
        clockIt({ id: 's-1', periodMonth: 6 }),
        clockIt({ id: 's-2', employee: { id: 'e-2', fullName: 'B' }, periodMonth: 8 }),
      ]);
      const fixture = await create();
      click(fixture, buttonOf(fixture));
      await settle(fixture);

      expect(mutate).toHaveBeenCalledTimes(1);
      expect(mutate.mock.calls[0][0].variables).toEqual({ from: '2026-06-01', to: '2026-08-31' });
    });

    it('does not reload the Clock-IT entries, which this page does not show', async () => {
      skips.set([clockIt()]);
      const fixture = await create();
      click(fixture, buttonOf(fixture));
      await settle(fixture);

      expect(query).not.toHaveBeenCalled();
    });

    it('tells the user when the sync worked', async () => {
      skips.set([clockIt()]);
      const fixture = await create();
      click(fixture, buttonOf(fixture));
      await settle(fixture);

      expect(toast.success).toHaveBeenCalledWith('Clock-IT data synced successfully.');
    });

    it('tells the user when the sync failed, and lets them try again', async () => {
      mutate.mockReturnValueOnce(throwError(() => new Error('boom')));
      skips.set([clockIt()]);
      const fixture = await create();
      click(fixture, buttonOf(fixture));
      await settle(fixture);

      expect(toast.error).toHaveBeenCalledWith('Failed to sync Clock-IT data.');
      expect(buttonOf(fixture)?.disabled).toBe(false);
    });

    it('shows a loading state and ignores more clicks while the sync runs', async () => {
      const pending = new Subject<{ data: null }>();
      mutate.mockReturnValueOnce(pending);
      skips.set([clockIt()]);
      const fixture = await create();
      click(fixture, buttonOf(fixture));

      const button = buttonOf(fixture);
      expect(button?.disabled).toBe(true);
      expect(button?.getAttribute('aria-busy')).toBe('true');
      click(fixture, button);
      expect(mutate).toHaveBeenCalledTimes(1);

      pending.next({ data: null });
      pending.complete();
      await settle(fixture);
      expect(buttonOf(fixture)?.disabled).toBe(false);
    });
  });

  describe('sync interval', () => {
    const pickers = (fixture: { debugElement: DebugElement }) =>
      fixture.debugElement
        .queryAll(By.directive(DatePickerComponent))
        .map((el) => el.componentInstance as DatePickerComponent);
    const resyncButton = (fixture: { nativeElement: unknown }) =>
      root(fixture).querySelector<HTMLButtonElement>('[data-testid="resync-tab"] button');
    const clockIt = (overrides: Partial<BonusComputeSkip> = {}) =>
      skip({ reason: 'NO_CLOCKIT_HOURS', ...overrides });

    it('shows a start and an end date picker next to Re-sync', async () => {
      skips.set([clockIt()]);
      const fixture = await create();

      expect(pickers(fixture)).toHaveLength(2);
    });

    it('starts on the months the rows are skipped for', async () => {
      skips.set([clockIt({ id: 's-1', periodMonth: 6 }), clockIt({ id: 's-2', periodMonth: 8 })]);
      const fixture = await create();
      const [from, to] = pickers(fixture);

      expect(from.selectedDate()).toEqual(new Date(2026, 5, 1));
      expect(to.selectedDate()).toEqual(new Date(2026, 7, 31));
    });

    it('has no pickers when there is nothing a Clock-IT sync can fix', async () => {
      skips.set([skip({ reason: 'NO_SENIORITY_LEVEL', periodMonth: null, periodYear: null })]);
      const fixture = await create();

      expect(pickers(fixture)).toHaveLength(0);
    });

    it('syncs the picked interval', async () => {
      skips.set([clockIt()]);
      const fixture = await create();
      const [from, to] = pickers(fixture);
      from.selectedDateChange.emit(new Date(2026, 4, 10));
      to.selectedDateChange.emit(new Date(2026, 8, 15));
      fixture.detectChanges();
      resyncButton(fixture)?.click();
      await settle(fixture);

      expect(mutate.mock.calls[0][0].variables).toEqual({ from: '2026-05-10', to: '2026-09-15' });
    });

    it('turns Re-sync off while the start is after the end', async () => {
      skips.set([clockIt()]);
      const fixture = await create();
      const [from] = pickers(fixture);
      from.selectedDateChange.emit(new Date(2026, 11, 1));
      fixture.detectChanges();

      expect(resyncButton(fixture)?.disabled).toBe(true);
      resyncButton(fixture)?.click();
      expect(mutate).not.toHaveBeenCalled();
    });
  });

  describe('pagination', () => {
    const employees = (count: number) =>
      Array.from({ length: count }, (_, i) =>
        skip({
          id: `s-${i + 1}`,
          employee: { id: `e-${i + 1}`, fullName: `Employee ${i + 1}` },
        }),
      );
    const rowsOf = (fixture: { nativeElement: unknown }) =>
      Array.from(root(fixture).querySelectorAll('tbody tr')).map(
        (row) => row.querySelector('td')?.textContent?.trim() ?? '',
      );
    const pageButton = (fixture: { nativeElement: unknown }, page: number) =>
      root(fixture).querySelector<HTMLButtonElement>('button[aria-label="Page ' + page + '"]');

    it('shows only the first ten rows of a long list', async () => {
      skips.set(employees(25));
      const fixture = await create();

      expect(rowsOf(fixture)).toHaveLength(10);
      expect(rowsOf(fixture)[0]).toBe('Employee 1');
      expect(rowsOf(fixture)[9]).toBe('Employee 10');
    });

    it('shows the pagination bar under the table with the range of rows', async () => {
      skips.set(employees(25));
      const fixture = await create();
      const bar = root(fixture).querySelector('auts-pagination');

      expect(bar?.textContent?.replace(/\s+/g, ' ')).toContain('Showing 1 to 10 of 25 Entries');
    });

    it('moves to another page when a page number is clicked', async () => {
      skips.set(employees(25));
      const fixture = await create();
      pageButton(fixture, 3)?.click();
      fixture.detectChanges();

      expect(rowsOf(fixture)).toEqual([
        'Employee 21',
        'Employee 22',
        'Employee 23',
        'Employee 24',
        'Employee 25',
      ]);
      expect(root(fixture).querySelector('auts-pagination')?.textContent).toContain('21');
    });

    it('shows more rows when a larger page size is chosen', async () => {
      skips.set(employees(25));
      const fixture = await create();
      fixture.componentInstance['store'].setPageSize(25);
      fixture.detectChanges();

      expect(rowsOf(fixture)).toHaveLength(25);
    });

    it('goes back to the first page when the search changes', async () => {
      skips.set(employees(25));
      const fixture = await create();
      pageButton(fixture, 3)?.click();
      fixture.detectChanges();
      fixture.componentInstance['store'].setSearch('employee 1');
      fixture.detectChanges();

      expect(fixture.componentInstance['store'].currentPage()).toBe(1);
      expect(rowsOf(fixture)[0]).toBe('Employee 1');
    });

    it('pages only the rows that match the filters', async () => {
      skips.set(employees(25));
      const fixture = await create();
      fixture.componentInstance['store'].setSearch('employee 2');
      fixture.detectChanges();

      expect(rowsOf(fixture)).toHaveLength(7);
    });

    it('hides the pagination bar when every row fits on one page', async () => {
      skips.set(employees(5));
      const fixture = await create();

      expect(rowsOf(fixture)).toHaveLength(5);
      expect(root(fixture).querySelector('auts-pagination nav')).toBeNull();
    });
  });
});
