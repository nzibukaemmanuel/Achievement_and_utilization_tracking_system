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
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusCalculatorState } from '@core/types/store.types';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';

export const BonusCalculatorStore = signalStore(
  withState<BonusCalculatorState>({
    piPeriodId: null,
    employeeSearch: '',
    selectedMonth: '',
    currentPage: 1,
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const piService = inject(PiService);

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

    const selectedPiPeriod = computed(
      () => piService.piPeriods().find((p) => p.id === store.piPeriodId()) ?? null,
    );

    const piMonthOptions = computed(() => {
      const pi = selectedPiPeriod();
      if (!pi) return [{ value: '', label: 'All Months' }];
      const start = new Date(pi.startDate);
      const end = new Date(pi.endDate ?? new Date().toISOString().split('T')[0]);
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
      piPeriodOptions: computed(() => [
        { value: '', label: 'All PI Periods' },
        ...piService.piPeriods().map((p) => ({ value: p.id, label: p.code })),
      ]),
      selectedPiPeriod,
      piMonthOptions,
      piPeriodLabel: computed(() => {
        const pi = selectedPiPeriod();
        if (!pi) return null;
        const startMonth = MONTH_SHORT_NAMES[new Date(pi.startDate).getMonth()];
        const endDate = pi.endDate ? new Date(pi.endDate) : null;
        const endMonth = endDate ? MONTH_SHORT_NAMES[endDate.getMonth()] : null;
        const range = endMonth ? `${startMonth}–${endMonth}` : startMonth;
        return `${pi.code} (${range})`;
      }),
    };
  }),
  withMethods((store) => {
    const service = inject(BonusCalculatorService);
    const toast = inject(ToastService);

    async function reloadScores(): Promise<void> {
      await service.load({
        piPeriodId: store.piPeriodId(),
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
      async initialize(piPeriodId: string | null): Promise<void> {
        patchState(store, { piPeriodId, selectedMonth: '', currentPage: 1 });
        await reloadScores();
      },
      async selectPiPeriod(piPeriodId: string): Promise<void> {
        patchState(store, { piPeriodId: piPeriodId || null, selectedMonth: '', currentPage: 1 });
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
        const piPeriodId = store.piPeriodId();
        if (!piPeriodId) {
          toast.error('Please select a PI period to compute scores.');
          return;
        }
        try {
          await service.compute(piPeriodId);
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
      const piService = inject(PiService);
      piService.load();
    },
  }),
);
