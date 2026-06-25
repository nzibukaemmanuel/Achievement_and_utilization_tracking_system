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
import { ThemeService } from '@core/services/theme/theme.service';
import type {
  DashboardState,
  DashboardTab,
  AllocationViewMode,
  BonusViewMode,
} from '@core/types/store.types';
import { getBarColors, getPieColors } from '@core/data/dashboard.data';
import { PI_STATUS_LABELS } from '@core/data/pi.data';

export const DashboardStore = signalStore(
  withState<DashboardState>({
    openMenuId: null,
    activeTab: 'overview',
    allocationViewMode: 'project',
    bonusViewMode: 'headcount',
  }),
  withComputed((store) => {
    const service = inject(DashboardService);
    const themeService = inject(ThemeService);

    return {
      loading: computed(() => service.loading()),
      overviewLoading: computed(() => service.overviewLoading()),
      activeTab: computed(() => store.activeTab()),
      allocationViewMode: computed(() => store.allocationViewMode()),

      statCards: computed(() => [
        { label: 'JUST ENDED PI', value: service.justEndedPiCode() ?? '—' },
        { label: 'TOTAL PROJECTS', value: String(service.totalProjects()) },
        { label: 'TOTAL CONFIGURATIONS', value: String(service.totalConfigurations()) },
        { label: 'TOTAL INACTIVE PIs', value: String(service.totalInactivePis()) },
      ]),

      barSeries: computed(() => [
        { name: 'Score', data: service.topProjects().map((p) => p.score) },
      ]),

      barCategories: computed(() => service.topProjects().map((p) => p.name)),

      barColors: computed(() => {
        const colors = getBarColors(themeService.isDark());
        const count = service.topProjects().length;
        return count > 0 ? colors.slice(0, count) : [...colors];
      }),

      barLegendItems: computed(() => {
        const colors = getBarColors(themeService.isDark());
        return service.topProjects().map((p, i) => ({
          name: p.name,
          color: colors[i % colors.length],
        }));
      }),

      pieSeries: computed(() => service.projectTypeSlices().map((s) => s.percentage)),

      pieLabels: computed(() => service.projectTypeSlices().map((s) => s.label)),

      pieColors: computed(() => {
        const colors = getPieColors(themeService.isDark());
        return service.projectTypeSlices().map((_, i) => colors[i % colors.length]);
      }),

      recentPis: computed(() => service.recentPis()),

      piStatusLabels: computed(() => PI_STATUS_LABELS),

      openMenuId: computed(() => store.openMenuId()),

      allocationLoading: computed(() => service.allocationLoading()),

      workforceTrend: computed(() => service.workforceTrend()),

      allocationStatCards: computed(() => {
        const trend = service.workforceTrend();
        const totalFTE = trend
          ? trend.rows.reduce((sum, r) => sum + r.totalCapacity, 0).toFixed(2)
          : '—';
        return [
          { label: 'PI TOTAL HEADCOUNT', value: trend ? String(trend.piTotalHeadcount) : '—' },
          {
            label: 'TOTAL FTE',
            value: totalFTE,
          },
          { label: 'LARGEST GROUP', value: trend?.largestGroup ?? '—' },
        ];
      }),

      allPiPeriods: computed(() => service.allPiPeriods()),

      justEndedPiCode: computed(() => service.justEndedPiCode()),

      bonusViewMode: computed(() => store.bonusViewMode()),
      bonusExpenditureLoading: computed(() => service.bonusExpenditureLoading()),
      bonusWorkforceTrend: computed(() => service.bonusWorkforceTrend()),
      bonusExpenditureReport: computed(() => service.bonusExpenditureReport()),
      bonusCountryOptions: computed(() => [
        { value: 'GHANA', label: 'Ghana' },
        { value: 'RWANDA', label: 'Rwanda' },
      ]),
      bonusStatCards: computed(() => {
        const countryReports = service.bonusCountryReports();
        const report = service.bonusExpenditureReport();
        if (countryReports.length > 0) {
          const bonusFte = report?.bonusFteTotal ?? 0;
          return [
            ...countryReports.map((cr) => ({
              label: `GRAND TOTAL BONUS FOR ${cr.country.toUpperCase()}`,
              value: cr.grandTotal.toLocaleString(),
            })),
            { label: 'BONUS FTE', value: bonusFte.toFixed(2) },
          ];
        }
        if (!report) return [];
        const countryPart = report.country ? ` FOR ${report.country.toUpperCase()}` : '';
        return [
          { label: `GRAND TOTAL BONUS${countryPart}`, value: report.grandTotal.toLocaleString() },
          { label: 'BONUS FTE', value: report.bonusFteTotal.toFixed(2) },
        ];
      }),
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
      loadOverview(piPeriodId: string | null): void {
        void service.fetchOverviewByPi(piPeriodId);
      },
      loadWorkforceTrend(
        piPeriodId: string,
        country?: string | null,
        category?: string | null,
      ): void {
        void service.fetchWorkforceTrend(piPeriodId, country, category);
      },
      setBonusViewMode(mode: BonusViewMode): void {
        patchState(store, { bonusViewMode: mode });
      },
      loadBonusExpenditure(piPeriodId: string, country?: string | null): void {
        void service.fetchBonusExpenditure(piPeriodId, country);
      },
      loadTopProjects(piPeriodId: string): void {
        void service.fetchTopProjectsForPi(piPeriodId);
      },
    };
  }),
  withHooks({
    onInit() {
      void inject(DashboardService).load();
    },
  }),
);
