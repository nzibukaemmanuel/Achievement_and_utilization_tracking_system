import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusScoresState } from '@core/types/store.types';
import type { PiEarnedBonusItem } from '@core/types/bonus-scores.types';
import { MONTH_SHORT_NAMES } from '@core/data/date.data';

export const BonusScoresStore = signalStore(
  withState<BonusScoresState>({
    piPeriodId: null,
    currentPage: 1,
    selectedEmployee: null,
    search: '',
    projectFilter: '',
  }),
  withComputed((store) => {
    const service = inject(BonusScoresService);
    const piService = inject(PiService);

    const selectedPiPeriod = computed(
      () => piService.piPeriods().find((p) => p.id === store.piPeriodId()) ?? null,
    );

    const meta = computed(() => service.piMeta());

    const filteredBonuses = computed(() => {
      const project = store.projectFilter();
      const q = store.search().toLowerCase().trim();
      let bonuses = service.piBonuses();
      if (project) {
        bonuses = bonuses.filter(
          (b) => (service.projectMap().get(b.employee.id) ?? '') === project,
        );
      }
      if (q) {
        bonuses = bonuses.filter(
          (b) =>
            b.employee.fullName.toLowerCase().includes(q) ||
            (service.projectMap().get(b.employee.id) ?? '').toLowerCase().includes(q),
        );
      }
      return bonuses;
    });

    return {
      loading: computed(() => service.piLoading()),
      computing: computed(() => service.computing()),
      modalLoading: computed(() => service.monthlyLoading()),
      piBonuses: computed(() => service.piBonuses()),
      filteredBonuses,
      monthlyGroups: computed(() => service.monthlyGroups()),
      seniorityMap: computed(() => service.seniorityMap()),
      projectMap: computed(() => service.projectMap()),
      lastComputedAt: computed(() => service.lastComputedAt()),
      projectOptions: computed(() => {
        const projects = new Set<string>();
        service.projectMap().forEach((name) => projects.add(name));
        return [
          { value: '', label: 'All Projects' },
          ...[...projects]
            .sort((a, b) => a.localeCompare(b))
            .map((name) => ({ value: name, label: name })),
        ];
      }),
      totalPages: computed(() => meta().totalPages),
      totalElements: computed(() => meta().totalElements),
      pageRangeEnd: computed(() => Math.min(store.currentPage() * PAGE_SIZE, meta().totalElements)),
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
    };
  }),
  withMethods((store) => {
    const service = inject(BonusScoresService);
    const toast = inject(ToastService);

    async function reloadBonuses(): Promise<void> {
      await service.loadPiBonuses({
        piPeriodId: store.piPeriodId(),
        search: store.search().trim() || null,
        page: store.currentPage(),
      });
    }

    return {
      setSearch(search: string): void {
        patchState(store, { search });
      },
      async searchBonuses(search: string): Promise<void> {
        patchState(store, { search, currentPage: 1 });
        await reloadBonuses();
      },
      setProjectFilter(projectFilter: string): void {
        patchState(store, { projectFilter });
      },
      async computeScores(): Promise<void> {
        const id = store.piPeriodId();
        if (!id) return;
        try {
          await service.computeScores(id);
          toast.success('Bonus scores calculated successfully.');
          await Promise.all([
            service.loadPiBonuses({ piPeriodId: id, page: store.currentPage() }),
            service.loadEnrichmentData(id),
          ]);
        } catch {
          toast.error('Failed to calculate bonus scores.');
        }
      },
      async initialize(piPeriodId: string | null): Promise<void> {
        patchState(store, { piPeriodId });
        await Promise.all([
          service.loadPiBonuses({ piPeriodId, page: 1 }),
          service.loadEnrichmentData(piPeriodId),
        ]);
      },
      async selectPiPeriod(piPeriodId: string): Promise<void> {
        const id = piPeriodId || null;
        patchState(store, { piPeriodId: id, currentPage: 1, selectedEmployee: null, search: '' });
        await Promise.all([
          service.loadPiBonuses({ piPeriodId: id, page: 1 }),
          service.loadEnrichmentData(id),
        ]);
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reloadBonuses();
      },
      async nextPage(): Promise<void> {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, service.piMeta().totalPages),
        }));
        await reloadBonuses();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reloadBonuses();
      },
      async selectEmployee(bonus: PiEarnedBonusItem): Promise<void> {
        const seniorityLevel = service.seniorityMap().get(bonus.employee.id) ?? '—';
        patchState(store, {
          selectedEmployee: {
            id: bonus.employee.id,
            fullName: bonus.employee.fullName,
            seniorityLevel,
            score: bonus.score,
          },
        });
        await service.loadMonthlyGroups({
          employeeId: bonus.employee.id,
          piPeriodId: store.piPeriodId(),
        });
      },
      closeModal(): void {
        patchState(store, { selectedEmployee: null });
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
