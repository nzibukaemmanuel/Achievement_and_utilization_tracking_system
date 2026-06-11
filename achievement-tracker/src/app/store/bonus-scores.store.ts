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
import type { BonusScoresState } from '@core/types/store.types';
import type { EmployeeScoreGroup } from '@core/types/bonus-calculator.types';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '@core/data/date.data';

export const BonusScoresStore = signalStore(
  withState<BonusScoresState>({
    piPeriodId: null,
    employeeSearch: '',
    projectId: null,
    currentPage: 1,
    selectedGroup: null,
  }),
  withComputed((store) => {
    const service = inject(BonusCalculatorService);
    const piService = inject(PiService);

    const selectedPiPeriod = computed(() =>
      piService.piPeriods().find((p) => p.id === store.piPeriodId()) ?? null,
    );

    const meta = computed(() => service.meta());

    const projectOptions = computed(() => {
      const groups = service.scores();
      const projects = new Map<string, string>();
      groups.forEach((g) => {
        projects.set(g.primary.project.id, g.primary.project.name);
        g.extras.forEach((e) => projects.set(e.project.id, e.project.name));
      });
      return [
        { value: '', label: 'All Projects' },
        ...Array.from(projects.entries()).map(([id, name]) => ({ value: id, label: name })),
      ];
    });

    const lastCalculated = computed(() => {
      const groups = service.scores();
      if (groups.length === 0) return null;
      const dates = groups
        .flatMap((g) => [g.primary, ...g.extras])
        .map((i) => i.computedAt)
        .filter(Boolean)
        .sort()
        .reverse();
      if (dates.length === 0) return null;
      const d = new Date(dates[0]);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' });
    });

    return {
      loading: computed(() => service.loading()),
      computing: computed(() => service.computing()),
      filteredScores: computed(() => service.scores()),
      totalPages: computed(() => meta().totalPages),
      totalElements: computed(() => meta().totalElements),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * PAGE_SIZE, meta().totalElements),
      ),
      pageNumbers: computed(() => buildPageNumbers(meta().totalPages, store.currentPage())),
      piPeriodOptions: computed(() => [
        { value: '', label: 'All PI Periods' },
        ...piService.piPeriods().map((p) => ({ value: p.id, label: p.code })),
      ]),
      selectedPiPeriod,
      piPeriodLabel: computed(() => {
        const pi = selectedPiPeriod();
        if (!pi) return null;
        const startMonth = MONTH_SHORT_NAMES[new Date(pi.startDate).getMonth()];
        const endDate = pi.endDate ? new Date(pi.endDate) : null;
        const endMonth = endDate ? MONTH_SHORT_NAMES[endDate.getMonth()] : null;
        const range = endMonth ? `${startMonth}–${endMonth}` : startMonth;
        return `${pi.code} (${range})`;
      }),
      projectOptions,
      lastCalculated,
    };
  }),
  withMethods((store) => {
    const service = inject(BonusCalculatorService);
    const toast = inject(ToastService);

    async function reloadScores(): Promise<void> {
      await service.load({
        piPeriodId: store.piPeriodId(),
        projectId: store.projectId(),
        employeeName: store.employeeSearch() || null,
        page: store.currentPage(),
      });
    }

    return {
      async initialize(piPeriodId: string | null): Promise<void> {
        patchState(store, { piPeriodId });
        await reloadScores();
      },
      async selectPiPeriod(piPeriodId: string): Promise<void> {
        patchState(store, { piPeriodId: piPeriodId || null, projectId: null, currentPage: 1 });
        await reloadScores();
      },
      setEmployeeSearch(query: string): void {
        patchState(store, { employeeSearch: query });
      },
      async searchEmployees(name: string): Promise<void> {
        patchState(store, { employeeSearch: name, currentPage: 1 });
        await reloadScores();
      },
      async filterByProject(projectId: string): Promise<void> {
        patchState(store, { projectId: projectId || null, currentPage: 1 });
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
      selectGroup(group: EmployeeScoreGroup): void {
        patchState(store, { selectedGroup: group });
      },
      closeModal(): void {
        patchState(store, { selectedGroup: null });
      },
      async computeScores(): Promise<void> {
        const piPeriodId = store.piPeriodId();
        if (!piPeriodId) {
          toast.error('Please select a PI period to compute scores.');
          return;
        }
        try {
          await service.compute(piPeriodId);
          toast.success('Bonus scores computed successfully.');
          await reloadScores();
        } catch {
          toast.error('Failed to compute bonus scores.');
        }
      },
    };
  }),
  withHooks({
    onInit() {
      const piService = inject(PiService);
      void piService.load();
    },
  }),
);

export function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? '';
}
