import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import {
  ALL_SKIPS_TAB,
  canResyncBonusSkip,
  clockItRangeForSkips,
  buildSkipTabs,
  filterBonusSkipGroups,
  filterBonusSkipGroupsByTab,
  groupBonusSkips,
  type SkipTabValue,
} from '@helpers/bonus-skips.utils';
import { PAGE_SIZE, buildPageNumbers } from '@helpers/pagination.utils';
import type { ClockItSyncRange } from '@core/types/resource.types';
import type { BonusSkipsState } from '@core/types/store.types';

export const BonusSkipsStore = signalStore(
  withState<BonusSkipsState>({
    bonusPeriodId: null,
    bonusPeriodCode: null,
    periodRange: null,
    loading: false,
    activeTab: ALL_SKIPS_TAB,
    syncFrom: null,
    syncTo: null,
    search: '',
    billability: '',
    currentPage: 1,
    pageSize: PAGE_SIZE,
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const clockItService = inject(ClockItService);
    const groups = computed(() => groupBonusSkips(service.skips()));
    const filteredGroups = computed(() =>
      filterBonusSkipGroups(
        filterBonusSkipGroupsByTab(groups(), store.activeTab()),
        store.search(),
        store.billability(),
      ),
    );
    const resyncableGroups = computed(() =>
      filterBonusSkipGroupsByTab(groups(), store.activeTab()).filter(canResyncBonusSkip),
    );
    const defaultSyncRange = computed(
      () => clockItRangeForSkips(resyncableGroups()) ?? store.periodRange(),
    );
    const syncRange = computed((): ClockItSyncRange | null => {
      const fallback = defaultSyncRange();
      const from = store.syncFrom() ?? fallback?.from;
      const to = store.syncTo() ?? fallback?.to;
      return from && to ? { from, to } : null;
    });
    const totalPages = computed(() =>
      Math.max(1, Math.ceil(filteredGroups().length / store.pageSize())),
    );
    return {
      /** Every skipped row of the period, grouped by employee, project, reason and detail. */
      groups,
      /** One tab per reason that has rows, after an "All" tab. */
      tabs: computed(() => buildSkipTabs(groups())),
      /** The groups of the active tab that match the search and the billability filter. */
      filteredGroups,
      isFiltering: computed(() => store.search().trim() !== '' || store.billability() !== ''),
      totalPages,
      /** The matching groups on the page on screen. */
      pagedGroups: computed(() => {
        const start = (store.currentPage() - 1) * store.pageSize();
        return filteredGroups().slice(start, start + store.pageSize());
      }),
      /** The position of the last row on the page, among all the matching rows. */
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * store.pageSize(), filteredGroups().length),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
      /** The rows a re-sync on the active tab covers: those a Clock-IT sync can fix. */
      resyncableGroups,
      /** True when the active tab has rows a Clock-IT re-sync can fix, so it shows Re-sync. */
      canResyncTab: computed(() => resyncableGroups().length > 0),
      /** The dates the re-sync covers: the picked ones, else the ones the tab's rows call for. */
      syncRange,
      /** True when the start date is after the end date, so the re-sync cannot run. */
      syncRangeInvalid: computed(() => {
        const range = syncRange();
        return range !== null && range.from > range.to;
      }),
      /** True while a Clock-IT re-sync is running. */
      isResyncing: computed(() => clockItService.loading()),
    };
  }),
  withMethods((store) => {
    const service = inject(BonusCalculatorService);
    const bonusPeriodService = inject(BonusPeriodService);
    const clockItService = inject(ClockItService);
    return {
      /** Loads the period's skipped rows, its code and its dates. */
      async load(bonusPeriodId: string): Promise<void> {
        patchState(store, {
          bonusPeriodId,
          loading: true,
          activeTab: ALL_SKIPS_TAB,
          syncFrom: null,
          syncTo: null,
          currentPage: 1,
        });
        const [, period] = await Promise.all([
          service.loadSkips(bonusPeriodId),
          bonusPeriodService.getById(bonusPeriodId).catch(() => null),
        ]);
        patchState(store, {
          loading: false,
          bonusPeriodCode: period?.code ?? null,
          periodRange: period
            ? { from: period.startDate.slice(0, 10), to: period.endDate.slice(0, 10) }
            : null,
        });
      },

      /** Changing the tab or the filters goes back to the first page, so the matches are not left out of view. */
      setActiveTab(activeTab: SkipTabValue): void {
        patchState(store, { activeTab, syncFrom: null, syncTo: null, currentPage: 1 });
      },

      setSearch(search: string): void {
        patchState(store, { search, currentPage: 1 });
      },

      setBillability(billability: string): void {
        patchState(store, { billability, currentPage: 1 });
      },

      resetFilters(): void {
        patchState(store, { search: '', billability: '', currentPage: 1 });
      },

      goToPage(page: number): void {
        patchState(store, { currentPage: Math.min(Math.max(page, 1), store.totalPages()) });
      },

      nextPage(): void {
        patchState(store, { currentPage: Math.min(store.currentPage() + 1, store.totalPages()) });
      },

      prevPage(): void {
        patchState(store, { currentPage: Math.max(store.currentPage() - 1, 1) });
      },

      setPageSize(pageSize: number): void {
        patchState(store, { pageSize, currentPage: 1 });
      },

      /** Picks the re-sync start date ("yyyy-MM-dd"); null goes back to the default. */
      setSyncFrom(syncFrom: string | null): void {
        patchState(store, { syncFrom });
      },

      /** Picks the re-sync end date ("yyyy-MM-dd"); null goes back to the default. */
      setSyncTo(syncTo: string | null): void {
        patchState(store, { syncTo });
      },

      /**
       * One Clock-IT sync for every row on the active tab that a sync can fix. It covers the dates
       * picked, and for an end left unpicked, the earliest to the latest month the rows name (the
       * whole period when none names a month). Does nothing when the start is after the end.
       */
      async resyncTab(): Promise<void> {
        const range = store.syncRange();
        if (clockItService.loading() || store.resyncableGroups().length === 0) return;
        if (store.syncRangeInvalid()) return;
        await clockItService.syncClockEntries(range, { reload: false });
      },
    };
  }),
);
