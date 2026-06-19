import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import type { DashboardState, DashboardTab, AllocationViewMode } from '@core/types/store.types';
import { getBarColors, getPieColors } from '@core/data/dashboard.data';
import { PI_STATUS_LABELS } from '@core/data/pi.data';

export const DashboardStore = signalStore(
  withState<DashboardState>({
    openMenuId: null,
    activeTab: 'overview',
    allocationViewMode: 'project',
  }),
  withComputed((store) => {
    const service = inject(DashboardService);

    return {
      loading: computed(() => service.loading()),
      activeTab: computed(() => store.activeTab()),
      allocationViewMode: computed(() => store.allocationViewMode()),

      statCards: computed(() => [
        { label: 'ACTIVE PI', value: service.activePiCode() ?? '—' },
        { label: 'TOTAL PROJECTS', value: String(service.totalProjects()) },
        { label: 'TOTAL CONFIGURATIONS', value: String(service.totalConfigurations()) },
        { label: 'TOTAL INACTIVE PIs', value: String(service.totalInactivePis()) },
      ]),

      barSeries: computed(() => [
        { name: 'Score', data: service.topProjects().map((p) => p.score) },
      ]),

      barCategories: computed(() => service.topProjects().map((p) => p.name)),

      barColors: computed(() => {
        const colors = getBarColors();
        const count = service.topProjects().length;
        return count > 0 ? (colors.slice(0, count) as string[]) : (colors as string[]);
      }),

      barLegendItems: computed(() => {
        const colors = getBarColors();
        return service.topProjects().map((p, i) => ({
          name: p.name,
          color: colors[i % colors.length] as string,
        }));
      }),

      pieSeries: computed(() => service.projectTypeSlices().map((s) => s.percentage)),

      pieLabels: computed(() => service.projectTypeSlices().map((s) => s.label)),

      pieColors: computed(() => {
        const colors = getPieColors();
        return service.projectTypeSlices().map((_, i) => colors[i % colors.length] as string);
      }),

      recentPis: computed(() => service.recentPis()),

      piStatusLabels: computed(() => PI_STATUS_LABELS),

      openMenuId: computed(() => store.openMenuId()),

      allocationLoading: computed(() => service.allocationLoading()),

      workforceTrend: computed(() => service.workforceTrend()),

      allocationStatCards: computed(() => {
        const trend = service.workforceTrend();
        const shareLabel =
          store.allocationViewMode() === 'project'
            ? 'CLIENT BILLABLE SHARE'
            : 'ASSOCIATE POSITION SHARE';
        return [
          { label: 'PI TOTAL HEADCOUNT', value: trend ? String(trend.piTotalHeadcount) : '—' },
          { label: shareLabel, value: trend ? String(trend.avgPerMonth) : '—' },
          { label: 'LARGEST GROUP', value: trend?.largestGroup ?? '—' },
        ];
      }),

      allPiPeriods: computed(() => service.allPiPeriods()),

      activePiCode: computed(() => service.activePiCode()),
    };
  }),
  withMethods((store) => {
    const service = inject(DashboardService);
    return {
      toggleMenu(id: string): void {
        patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
      },
      closeMenu(): void {
        patchState(store, { openMenuId: null });
      },
      setTab(tab: DashboardTab): void {
        patchState(store, { activeTab: tab });
      },
      setAllocationViewMode(mode: AllocationViewMode): void {
        patchState(store, { allocationViewMode: mode });
      },
      loadWorkforceTrend(
        piPeriodId: string,
        country?: string | null,
        category?: string | null,
      ): void {
        void service.fetchWorkforceTrend(piPeriodId, country, category);
      },
    };
  }),
  withHooks({
    onInit() {
      void inject(DashboardService).load();
    },
  }),
);
