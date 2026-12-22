import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BonusSkipsStore } from './bonus-skips.store';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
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

describe('BonusSkipsStore', () => {
  const skips = signal<BonusComputeSkip[]>([]);
  const loadSkips = vi.fn(async () => undefined);
  const getById = vi.fn();
  const clockItLoading = signal(false);
  const syncClockEntries = vi.fn(async () => undefined);
  let store: InstanceType<typeof BonusSkipsStore>;

  beforeEach(() => {
    skips.set([]);
    loadSkips.mockClear();
    getById.mockReset();
    clockItLoading.set(false);
    syncClockEntries.mockClear();
    getById.mockResolvedValue({
      id: 'bp-1',
      code: 'BP-26.3',
      startDate: '2026-06-01',
      endDate: '2026-08-31',
      piPeriod: { id: 'pi-1' },
    });
    TestBed.configureTestingModule({
      providers: [
        BonusSkipsStore,
        { provide: BonusCalculatorService, useValue: { skips, loadSkips } },
        { provide: BonusPeriodService, useValue: { getById } },
        { provide: ClockItService, useValue: { loading: clockItLoading, syncClockEntries } },
      ],
    });
    store = TestBed.inject(BonusSkipsStore);
  });

  describe('load', () => {
    it('loads the skipped rows of the period', async () => {
      await store.load('bp-1');

      expect(loadSkips).toHaveBeenCalledWith('bp-1');
      expect(store.bonusPeriodId()).toBe('bp-1');
    });

    it('keeps the period code and its dates', async () => {
      await store.load('bp-1');

      expect(store.bonusPeriodCode()).toBe('BP-26.3');
      expect(store.periodRange()).toEqual({ from: '2026-06-01', to: '2026-08-31' });
    });

    it('still shows the rows when the period cannot be read', async () => {
      getById.mockRejectedValue(new Error('not found'));
      await store.load('bp-1');

      expect(store.bonusPeriodCode()).toBeNull();
      expect(store.periodRange()).toBeNull();
      expect(store.loading()).toBe(false);
    });

    it('is loading until both the rows and the period have arrived', async () => {
      let finish: () => void = () => undefined;
      loadSkips.mockImplementationOnce(
        () => new Promise<undefined>((resolve) => (finish = () => resolve(undefined))),
      );
      const loading = store.load('bp-1');

      expect(store.loading()).toBe(true);
      finish();
      await loading;
      expect(store.loading()).toBe(false);
    });
  });

  describe('groups', () => {
    it('groups the skipped rows by employee, project, reason and detail', () => {
      skips.set([skip({ id: 's-1', periodMonth: 6 }), skip({ id: 's-2', periodMonth: 7 })]);

      expect(store.groups()).toHaveLength(1);
      expect(store.groups()[0].months).toEqual(['06/2026', '07/2026']);
    });
  });

  describe('filters', () => {
    beforeEach(() => {
      skips.set([
        skip({ id: 's-1', employee: { id: 'e-1', fullName: 'Afenyo Markin' } }),
        skip({
          id: 's-2',
          employee: { id: 'e-2', fullName: 'Bismark Kadogbe' },
          reason: 'BILLABILITY_NOT_SET',
        }),
      ]);
    });

    it('shows every group when nothing is filtered', () => {
      expect(store.filteredGroups()).toHaveLength(2);
      expect(store.isFiltering()).toBe(false);
    });

    it('searches the employee name', () => {
      store.setSearch('bismark');

      expect(store.filteredGroups().map((g) => g.employee)).toEqual(['Bismark Kadogbe']);
      expect(store.isFiltering()).toBe(true);
    });

    it('filters by billability status', () => {
      store.setBillability('BILLABILITY_NOT_SET');

      expect(store.filteredGroups().map((g) => g.employee)).toEqual(['Bismark Kadogbe']);
    });

    it('combines the search and the billability filter', () => {
      store.setSearch('afenyo');
      store.setBillability('BILLABILITY_NOT_SET');

      expect(store.filteredGroups()).toEqual([]);
    });

    it('clears both filters', () => {
      store.setSearch('afenyo');
      store.setBillability('BILLABILITY_NOT_SET');
      store.resetFilters();

      expect(store.filteredGroups()).toHaveLength(2);
      expect(store.isFiltering()).toBe(false);
    });
  });

  describe('re-sync', () => {
    it('is re-syncing while the Clock-IT sync runs, and not before or after', () => {
      expect(store.isResyncing()).toBe(false);
      clockItLoading.set(true);
      expect(store.isResyncing()).toBe(true);
      clockItLoading.set(false);
      expect(store.isResyncing()).toBe(false);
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

    beforeEach(() => skips.set(employees(25)));

    it('starts on the first page with ten rows', () => {
      expect(store.currentPage()).toBe(1);
      expect(store.pageSize()).toBe(10);
      expect(store.pagedGroups().map((g) => g.employee)).toEqual(
        Array.from({ length: 10 }, (_, i) => `Employee ${i + 1}`),
      );
    });

    it('counts the pages from the matching rows', () => {
      expect(store.totalPages()).toBe(3);
    });

    it('is on one page when there are no rows', () => {
      skips.set([]);

      expect(store.totalPages()).toBe(1);
      expect(store.pagedGroups()).toEqual([]);
    });

    it('goes to a page and shows its rows', () => {
      store.goToPage(2);

      expect(store.pagedGroups()[0].employee).toBe('Employee 11');
      expect(store.pagedGroups()).toHaveLength(10);
    });

    it('shows the rest of the rows on the last page', () => {
      store.goToPage(3);

      expect(store.pagedGroups().map((g) => g.employee)).toEqual([
        'Employee 21',
        'Employee 22',
        'Employee 23',
        'Employee 24',
        'Employee 25',
      ]);
      expect(store.pageRangeEnd()).toBe(25);
    });

    it('stays between the first and the last page', () => {
      store.goToPage(99);
      expect(store.currentPage()).toBe(3);
      store.goToPage(0);
      expect(store.currentPage()).toBe(1);
    });

    it('moves to the next and the previous page, and stops at either end', () => {
      store.prevPage();
      expect(store.currentPage()).toBe(1);
      store.nextPage();
      store.nextPage();
      store.nextPage();
      expect(store.currentPage()).toBe(3);
      store.prevPage();
      expect(store.currentPage()).toBe(2);
    });

    it('reports where the page ends among all the rows', () => {
      expect(store.pageRangeEnd()).toBe(10);
      store.goToPage(2);
      expect(store.pageRangeEnd()).toBe(20);
    });

    it('lists the page numbers around the current page', () => {
      expect(store.pageNumbers()).toEqual([1, 2, 3]);
    });

    it('changes how many rows a page holds and goes back to the first page', () => {
      store.goToPage(3);
      store.setPageSize(25);

      expect(store.currentPage()).toBe(1);
      expect(store.totalPages()).toBe(1);
      expect(store.pagedGroups()).toHaveLength(25);
    });

    it('goes back to the first page when the search changes', () => {
      store.goToPage(3);
      store.setSearch('employee 2');

      expect(store.currentPage()).toBe(1);
    });

    it('goes back to the first page when the billability filter changes', () => {
      store.goToPage(3);
      store.setBillability('BILLABILITY_NOT_SET');

      expect(store.currentPage()).toBe(1);
    });

    it('goes back to the first page when the filters are cleared', () => {
      store.goToPage(2);
      store.resetFilters();

      expect(store.currentPage()).toBe(1);
    });

    it('goes back to the first page when a period is loaded', async () => {
      store.goToPage(2);
      await store.load('bp-2');

      expect(store.currentPage()).toBe(1);
    });

    it('pages only the rows that match the filters', () => {
      store.setSearch('employee 2');

      expect(store.filteredGroups()).toHaveLength(7);
      expect(store.totalPages()).toBe(1);
      expect(store.pagedGroups()).toHaveLength(7);
    });
  });

  describe('tabs', () => {
    beforeEach(() => {
      skips.set([
        skip({ id: '1', reason: 'NO_CLOCKIT_HOURS' }),
        skip({
          id: '2',
          employee: { id: 'e-2', fullName: 'Ama Boateng' },
          reason: 'NO_CLOCKIT_HOURS',
          periodMonth: 8,
        }),
        skip({ id: '3', reason: 'NO_SENIORITY_LEVEL', periodMonth: null, periodYear: null }),
      ]);
    });

    it('starts on the all tab with every row', () => {
      expect(store.activeTab()).toBe('ALL');
      expect(store.filteredGroups()).toHaveLength(3);
    });

    it('builds a tab per reason with its row count', () => {
      expect(store.tabs().map((tab) => tab.label)).toEqual([
        'All (3)',
        'No Clock-IT hours (2)',
        'No seniority level (1)',
      ]);
    });

    it('shows only the rows of the selected tab', () => {
      store.setActiveTab('NO_SENIORITY_LEVEL');

      expect(store.filteredGroups().map((group) => group.reason)).toEqual(['NO_SENIORITY_LEVEL']);
    });

    it('applies the search on top of the tab', () => {
      store.setActiveTab('NO_CLOCKIT_HOURS');
      store.setSearch('ama');

      expect(store.filteredGroups().map((group) => group.employee)).toEqual(['Ama Boateng']);
    });

    it('goes back to the first page when the tab changes', () => {
      store.goToPage(2);
      store.setActiveTab('NO_CLOCKIT_HOURS');

      expect(store.currentPage()).toBe(1);
    });

    it('goes back to the all tab when a period is loaded', async () => {
      store.setActiveTab('NO_CLOCKIT_HOURS');
      await store.load('bp-2');

      expect(store.activeTab()).toBe('ALL');
    });
  });

  describe('resyncTab', () => {
    beforeEach(async () => {
      await store.load('bp-1');
      skips.set([
        skip({ id: '1', reason: 'NO_CLOCKIT_HOURS', periodMonth: 7 }),
        skip({
          id: '2',
          employee: { id: 'e-2', fullName: 'Ama Boateng' },
          reason: 'NO_CLOCKIT_HOURS',
          periodMonth: 6,
        }),
        skip({ id: '3', reason: 'NO_SENIORITY_LEVEL' }),
      ]);
    });

    it('syncs one range from the earliest to the latest month of the fixable rows', async () => {
      await store.resyncTab();

      expect(syncClockEntries).toHaveBeenCalledTimes(1);
      expect(syncClockEntries).toHaveBeenCalledWith(
        { from: '2026-06-01', to: '2026-07-31' },
        { reload: false },
      );
    });

    it('syncs the whole period when no fixable row names a month', async () => {
      skips.set([skip({ reason: 'NO_CLOCKIT_HOURS', periodMonth: null, periodYear: null })]);
      await store.resyncTab();

      expect(syncClockEntries).toHaveBeenCalledWith(
        { from: '2026-06-01', to: '2026-08-31' },
        { reload: false },
      );
    });

    it('can be offered on the all tab and the Clock-IT tab but not on another', () => {
      expect(store.canResyncTab()).toBe(true);
      store.setActiveTab('NO_CLOCKIT_HOURS');
      expect(store.canResyncTab()).toBe(true);
      store.setActiveTab('NO_SENIORITY_LEVEL');
      expect(store.canResyncTab()).toBe(false);
    });

    it('does nothing on a tab with no fixable rows', async () => {
      store.setActiveTab('NO_SENIORITY_LEVEL');
      await store.resyncTab();

      expect(syncClockEntries).not.toHaveBeenCalled();
    });

    it('ignores a click while a sync is running', async () => {
      clockItLoading.set(true);
      await store.resyncTab();

      expect(syncClockEntries).not.toHaveBeenCalled();
    });

    describe('picked dates', () => {
      it('start on the range the rows call for', () => {
        expect(store.syncRange()).toEqual({ from: '2026-06-01', to: '2026-07-31' });
      });

      it('sync the picked start and end instead', async () => {
        store.setSyncFrom('2026-05-10');
        store.setSyncTo('2026-09-15');
        await store.resyncTab();

        expect(syncClockEntries).toHaveBeenCalledWith(
          { from: '2026-05-10', to: '2026-09-15' },
          { reload: false },
        );
      });

      it('keep the default for the end that is not picked', () => {
        store.setSyncFrom('2026-06-15');

        expect(store.syncRange()).toEqual({ from: '2026-06-15', to: '2026-07-31' });
      });

      it('go back to the default when a date is cleared', () => {
        store.setSyncFrom('2026-06-15');
        store.setSyncFrom(null);

        expect(store.syncRange()?.from).toBe('2026-06-01');
      });

      it('block the sync when the start is after the end', async () => {
        store.setSyncFrom('2026-08-01');
        store.setSyncTo('2026-07-01');
        await store.resyncTab();

        expect(store.syncRangeInvalid()).toBe(true);
        expect(syncClockEntries).not.toHaveBeenCalled();
      });

      it('are forgotten when the tab changes', () => {
        store.setSyncFrom('2026-05-10');
        store.setActiveTab('NO_CLOCKIT_HOURS');

        expect(store.syncRange()?.from).toBe('2026-06-01');
      });
    });
  });
});
