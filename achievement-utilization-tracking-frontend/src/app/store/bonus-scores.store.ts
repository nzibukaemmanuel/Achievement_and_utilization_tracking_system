import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusScoresState } from '@core/types/store.types';
import { BonusScoresExportService } from '@core/services/bonus-scores/bonus-scores-export.service';
import type { BonusScoresExportFormat, EarnedBonusItem } from '@core/types/bonus-scores.types';
import { buildBonusScoresExportPayload } from '@core/data/bonus-scores-export.data';
import { MONTH_SHORT_NAMES } from '@core/data/date.data';
import { COUNTRY_FILTER_OPTIONS } from '@core/data/resource.data';
import { filterEarnedBonuses } from '@helpers/bonus-scores-filter.utils';

export const BonusScoresStore = signalStore(
  withState<BonusScoresState>({
    bonusPeriodId: null,
    currentPage: 1,
    pageSize: PAGE_SIZE,
    selectedEmployee: null,
    search: '',
    projectFilter: '',
    countryFilter: '',
    exporting: false,
  }),
  withComputed((store) => {
    const service = inject(BonusScoresService);
    const bonusPeriodService = inject(BonusPeriodService);

    const selectedBonusPeriod = computed(
      () => bonusPeriodService.bonusPeriods().find((p) => p.id === store.bonusPeriodId()) ?? null,
    );

    const meta = computed(() => service.bonusesMeta());

    const filteredBonuses = computed(() =>
      filterEarnedBonuses(
        service.bonuses(),
        {
          project: store.projectFilter(),
          country: store.countryFilter(),
          search: store.search(),
        },
        service.projectMap(),
      ),
    );

    return {
      loading: computed(() => service.bonusesLoading()),
      computing: computed(() => service.computing()),
      modalLoading: computed(() => service.monthlyLoading()),
      bonuses: computed(() => service.bonuses()),
      filteredBonuses,
      monthlyEarnedBonuses: computed(() => service.monthlyEarnedBonuses()),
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
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * store.pageSize(), meta().totalElements),
      ),
      pageNumbers: computed(() => buildPageNumbers(meta().totalPages, store.currentPage())),
      bonusPeriodOptions: computed(() => [
        { value: '', label: 'All Bonus Periods' },
        ...bonusPeriodService.bonusPeriods().map((p) => ({ value: p.id, label: p.code })),
      ]),
      countryFilterOptions: computed(() => COUNTRY_FILTER_OPTIONS),
      selectedBonusPeriod,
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
    const service = inject(BonusScoresService);
    const toast = inject(ToastService);
    const exportService = inject(BonusScoresExportService);

    async function reloadBonuses(): Promise<void> {
      await service.loadEarnedBonuses({
        bonusPeriodId: store.bonusPeriodId(),
        search: store.search().trim() || null,
        page: store.currentPage(),
        pageSize: store.pageSize(),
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
      setCountryFilter(countryFilter: string): void {
        patchState(store, { countryFilter });
      },
      async computeScores(): Promise<void> {
        const id = store.bonusPeriodId();
        if (!id) return;
        try {
          await service.computeScores(id);
          await Promise.all([
            service.loadEarnedBonuses({
              bonusPeriodId: id,
              page: store.currentPage(),
              pageSize: store.pageSize(),
            }),
            service.loadEnrichmentData(id),
          ]);
          toast.success('Bonus scores calculated successfully.');
        } catch {
          toast.error('Failed to calculate bonus scores.');
        }
      },
      async initialize(bonusPeriodId: string | null): Promise<void> {
        patchState(store, { bonusPeriodId });
        await Promise.all([
          service.loadEarnedBonuses({ bonusPeriodId, page: 1, pageSize: store.pageSize() }),
          service.loadEnrichmentData(bonusPeriodId),
        ]);
      },
      async selectBonusPeriod(bonusPeriodId: string): Promise<void> {
        const id = bonusPeriodId || null;
        patchState(store, {
          bonusPeriodId: id,
          currentPage: 1,
          selectedEmployee: null,
          search: '',
          countryFilter: '',
        });
        await Promise.all([
          service.loadEarnedBonuses({ bonusPeriodId: id, page: 1, pageSize: store.pageSize() }),
          service.loadEnrichmentData(id),
        ]);
      },
      async setPageSize(size: number): Promise<void> {
        patchState(store, { pageSize: size, currentPage: 1 });
        await reloadBonuses();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await reloadBonuses();
      },
      async nextPage(): Promise<void> {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, service.bonusesMeta().totalPages),
        }));
        await reloadBonuses();
      },
      async prevPage(): Promise<void> {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
        await reloadBonuses();
      },
      async selectEmployee(bonus: EarnedBonusItem): Promise<void> {
        const seniorityLevel = service.seniorityMap().get(bonus.employee.id) ?? '—';
        patchState(store, {
          selectedEmployee: {
            id: bonus.employee.id,
            fullName: bonus.employee.fullName,
            seniorityLevel,
            score: bonus.score,
          },
        });
        await service.loadMonthlyEarnedBonuses({
          employeeId: bonus.employee.id,
          bonusPeriodId: store.bonusPeriodId(),
        });
      },
      /**
       * Exports the bonus scores the page's period and filters select, across every page rather than
       * only the one on screen, together with the calculation's warnings.
       */
      async exportScores(format: BonusScoresExportFormat): Promise<void> {
        if (store.exporting()) return;
        patchState(store, { exporting: true });
        try {
          const bonusPeriodId = store.bonusPeriodId();
          const filters = {
            project: store.projectFilter(),
            country: store.countryFilter(),
            search: store.search(),
          };
          const [allBonuses, skips] = await Promise.all([
            service.fetchAllEarnedBonuses(bonusPeriodId),
            service.fetchComputeSkips(bonusPeriodId),
          ]);
          const bonuses = filterEarnedBonuses(allBonuses, filters, service.projectMap());
          if (bonuses.length === 0) {
            toast.error('There are no bonus scores to export.');
            return;
          }
          await exportService.export(
            buildBonusScoresExportPayload({
              periodCode: store.selectedBonusPeriod()?.code ?? '',
              periodLabel: store.bonusPeriodLabel() ?? '',
              bonuses,
              skips,
              projectMap: service.projectMap(),
              seniorityMap: service.seniorityMap(),
              filters,
              generatedAt: new Date().toLocaleString(),
            }),
            format,
          );
          toast.success(`Bonus scores exported as ${format === 'excel' ? 'Excel' : 'PDF'}.`);
        } catch {
          toast.error('Failed to export bonus scores. Please try again.');
        } finally {
          patchState(store, { exporting: false });
        }
      },
      closeModal(): void {
        patchState(store, { selectedEmployee: null });
      },
    };
  }),
  withHooks({
    onInit() {
      const bonusPeriodService = inject(BonusPeriodService);
      bonusPeriodService.loadIfNeeded();
    },
  }),
);
