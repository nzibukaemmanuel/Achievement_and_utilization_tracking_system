import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusCalculatorState } from '@core/types/store.types';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';

export const BonusCalculatorStore = signalStore(
  withState<BonusCalculatorState>({
    bonusPeriodId: null,
    employeeSearch: '',
    selectedMonth: '',
    currentPage: 1,
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const bonusPeriodService = inject(BonusPeriodService);

    const filteredScores = computed(() => {
      const q = store.employeeSearch().toLowerCase().trim();
      if (!q) return service.scores();
      return service
        .scores()
        .filter(
          (g) =>
            g.primary.employee.fullName.toLowerCase().includes(q) ||
            g.primary.project.name.toLowerCase().includes(q),
        );
    });

    const selectedBonusPeriod = computed(
      () => bonusPeriodService.bonusPeriods().find((p) => p.id === store.bonusPeriodId()) ?? null,
    );

    const piMonthOptions = computed(() => {
      const bp = selectedBonusPeriod();
      if (!bp) return [{ value: '', label: 'All Months' }];
      const start = new Date(bp.startDate);
      const end = new Date(bp.endDate ?? new Date().toISOString().split('T')[0]);
      const options: { value: string; label: string }[] = [{ value: '', label: 'All Months' }];
      const cur = new Date(start.getFullYear(), start.getMonth(), 1);
      const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
      while (cur <= endMonth) {
        options.push({ value: String(cur.getMonth() + 1), label: MONTH_NAMES[cur.getMonth()] });
        cur.setMonth(cur.getMonth() + 1);
      }
      return options;
    });

    const meta = computed(() => service.meta());

    return {
      loading: computed(() => service.loading()),
      computing: computed(() => service.computing()),
      lastComputedAt: computed(() => service.lastComputedAt()),
      filteredScores,
      totalPages: computed(() => meta().totalPages),
      totalElements: computed(() => meta().totalElements),
      pageRangeEnd: computed(() => Math.min(store.currentPage() * PAGE_SIZE, meta().totalElements)),
      pageNumbers: computed(() => buildPageNumbers(meta().totalPages, store.currentPage())),
      bonusPeriodOptions: computed(() => [
        { value: '', label: 'All Bonus Periods' },
        ...bonusPeriodService.bonusPeriods().map((p) => ({ value: p.id, label: p.code })),
      ]),
      selectedBonusPeriod,
      piMonthOptions,
      bonusPeriodLabel: computed(() => {
        const bp = selectedBonusPeriod();
        if (!bp) return null;
        const startMonth = MONTH_SHORT_NAMES[new Date(bp.startDate).getMonth()];
        const endDate = bp.endDate ? new Date(bp.endDate) : null;
        const endMonth = endDate ? MONTH_SHORT_NAMES[endDate.getMonth()] : null;
        const range = endMonth ? `${startMonth}–${endMonth}` : startMonth;
        return `${bp.code} (${range})`;
      }),
    };
  }),
  withMethods((store) => {
    const service = inject(BonusCalculatorService);
    const toast = inject(ToastService);

    async function reloadScores(): Promise<void> {
      await service.load({
        bonusPeriodId: store.bonusPeriodId(),
        periodMonth: store.selectedMonth() ? Number(store.selectedMonth()) : null,
        search: store.employeeSearch() || null,
        page: store.currentPage(),
      });
    }

    return {
      setEmployeeSearch(query: string): void {
        patchState(store, { employeeSearch: query });
      },
      async searchEmployees(name: string): Promise<void> {
        patchState(store, { employeeSearch: name, currentPage: 1 });
        await reloadScores();
      },
      async initialize(bonusPeriodId: string | null): Promise<void> {
        patchState(store, { bonusPeriodId, selectedMonth: '', currentPage: 1 });
        await reloadScores();
      },
      async selectBonusPeriod(bonusPeriodId: string): Promise<void> {
        patchState(store, {
          bonusPeriodId: bonusPeriodId || null,
          selectedMonth: '',
          currentPage: 1,
        });
        await reloadScores();
      },
      async filterByMonth(month: string): Promise<void> {
        patchState(store, { selectedMonth: month, currentPage: 1 });
        await reloadScores();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reloadScores();
      },
      async nextPage(): Promise<void> {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, service.meta().totalPages),
        }));
        await reloadScores();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reloadScores();
      },
      async computeScores(): Promise<void> {
        const bonusPeriodId = store.bonusPeriodId();
        if (!bonusPeriodId) {
          toast.error('Please select a Bonus Period to compute scores.');
          return;
        }
        try {
          await service.compute(bonusPeriodId);
          toast.success('Monthly scores computed successfully.');
          await reloadScores();
        } catch {
          // Apollo errorLink handles the toast
        }
      },
    };
  }),
  withHooks({
    onInit() {
      const bonusPeriodService = inject(BonusPeriodService);
      bonusPeriodService.load();
    },
  }),
);
