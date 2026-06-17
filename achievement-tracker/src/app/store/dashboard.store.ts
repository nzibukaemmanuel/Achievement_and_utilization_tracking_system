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
import type { DashboardState } from '@core/types/store.types';
import { BAR_COLORS, PIE_COLORS } from '@core/data/dashboard.data';
import { PI_STATUS_LABELS } from '@core/data/pi.data';

export const DashboardStore = signalStore(
  withState<DashboardState>({ openMenuId: null }),
  withComputed((store) => {
    const service = inject(DashboardService);

    return {
      loading: computed(() => service.loading()),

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
        const count = service.topProjects().length;
        return count > 0 ? (BAR_COLORS.slice(0, count) as string[]) : (BAR_COLORS as string[]);
      }),

      barLegendItems: computed(() =>
        service.topProjects().map((p, i) => ({
          name: p.name,
          color: BAR_COLORS[i % BAR_COLORS.length] as string,
        })),
      ),

      pieSeries: computed(() => service.projectTypeSlices().map((s) => s.percentage)),

      pieLabels: computed(() => service.projectTypeSlices().map((s) => s.label)),

      pieColors: computed(() =>
        service.projectTypeSlices().map((_, i) => PIE_COLORS[i % PIE_COLORS.length] as string),
      ),

      recentPis: computed(() => service.recentPis()),

      piStatusLabels: computed(() => PI_STATUS_LABELS),

      openMenuId: computed(() => store.openMenuId()),
    };
  }),
  withMethods((store) => ({
    toggleMenu(id: string): void {
      patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
    },
    closeMenu(): void {
      patchState(store, { openMenuId: null });
    },
  })),
  withHooks({
    onInit() {
      void inject(DashboardService).load();
    },
  }),
);
