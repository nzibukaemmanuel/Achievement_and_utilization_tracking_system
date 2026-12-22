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
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import { BonusExpenditureExportService } from '@core/services/bonus-expenditure/bonus-expenditure-export.service';
import type {
  DashboardState,
  DashboardTab,
  AllocationViewMode,
  BonusViewMode,
} from '@core/types/store.types';
import type {
  BonusCountryDetail,
  BonusExpenditureDetail,
  BonusExpenditureGroup,
  BonusExportFormat,
  BonusExportPayload,
  BonusTableRow,
} from '@core/types/dashboard.types';
import {
  getBarColorsDark,
  getBarColorsLight,
  getPieColors,
  MONTH_ABBR,
  SENIORITY_ROW_ORDER,
  SENIORITY_BADGE_CONFIG,
  BASE_BADGE_CLASSES,
  BONUS_ELIGIBILITY_LABELS,
  BONUS_CATEGORY_ORDER,
  EMPTY_BONUS_EXPENDITURE_DETAIL,
  RECENT_PERIODS_LIMIT,
  formatPiMonthRange,
} from '@core/data/dashboard.data';
import { bonusCountryLabel } from '@core/data/bonus-expenditure.data';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import { PI_STATUS_LABELS } from '@core/data/pi.data';
import type { GroupedDynamicDetail } from '@core/types/table.types';

function sumRowsForCategoryLevelMonth<
  T extends {
    periodMonth: number;
    periodYear: number;
    projectCategory: string;
    seniorityLevel: string;
  },
>(
  rows: T[],
  cat: string,
  level: string,
  month: { periodMonth: number; periodYear: number },
  getValue: (row: T) => number,
): number {
  return rows
    .filter(
      (r) =>
        r.projectCategory === cat &&
        r.periodMonth === month.periodMonth &&
        r.periodYear === month.periodYear &&
        SENIORITY_CODE_TO_LEVEL[r.seniorityLevel] === level,
    )
    .reduce((sum, r) => sum + getValue(r), 0);
}

function buildBonusDetailFromRows<
  T extends {
    periodMonth: number;
    periodYear: number;
    projectCategory: string;
    seniorityLevel: string;
  },
>(
  sortedMonths: { periodMonth: number; periodYear: number; total: number }[],
  rows: T[],
  getValue: (row: T) => number,
): BonusExpenditureDetail {
  const monthHeaders = sortedMonths.map((m) => (MONTH_ABBR[m.periodMonth - 1] ?? '').toUpperCase());

  const groups = BONUS_CATEGORY_ORDER.map((cat) => {
    const categoryLabel = BONUS_ELIGIBILITY_LABELS[cat] ?? cat;
    const tableRows: BonusTableRow[] = SENIORITY_ROW_ORDER.map((level) => {
      const counts = sortedMonths.map((month) =>
        sumRowsForCategoryLevelMonth(rows, cat, level, month, getValue),
      );
      return { id: `${cat}-${level}`, level, counts, piTotal: counts.reduce((a, b) => a + b, 0) };
    });
    const subtotalCounts = sortedMonths.map((_, i) =>
      tableRows.reduce((sum, r) => sum + (r.counts[i] ?? 0), 0),
    );
    return {
      category: cat,
      categoryLabel,
      rows: tableRows,
      subtotalCounts,
      subtotalPiTotal: tableRows.reduce((sum, r) => sum + r.piTotal, 0),
    };
  });

  const grandTotalCounts = sortedMonths.map((_, i) =>
    groups.reduce((sum, g) => sum + (g.subtotalCounts[i] ?? 0), 0),
  );
  const grandTotalPiTotal = groups.reduce((sum, g) => sum + g.subtotalPiTotal, 0);

  return { monthHeaders, groups, grandTotalCounts, grandTotalPiTotal };
}

export const DashboardStore = signalStore(
  withState<DashboardState>({
    openMenuId: null,
    activeTab: 'overview',
    allocationViewMode: 'project',
    bonusViewMode: 'headcount',
    selectedBonusPeriod: '',
    resolvedBonusPeriodPiId: null,
    selectedBonusCountry: '',
    exporting: false,
    exportDropdownOpen: false,
    exportMenuPosition: { top: 0, left: 0 },
  }),
  withComputed((store) => {
    const service = inject(DashboardService);
    const themeService = inject(ThemeService);

    return {
      loading: computed(() => service.loading()),
      overviewLoading: computed(() => service.overviewLoading()),

      statCards: computed(() => [
        { label: 'JUST ENDED PI', value: service.pi().active?.code ?? '—' },
        { label: 'JUST ENDED BONUS PERIOD', value: service.bonusPeriod().active?.code ?? '—' },
        { label: 'TOTAL NUMBER OF PROJECTS', value: String(service.pi().totalProjects) },
        { label: 'TOTAL NUMBER OF INACTIVE PIs', value: String(service.pi().totalInactivePis) },
      ]),

      barSeries: computed(() => [
        { name: 'Score', data: service.pi().topProjects.map((p) => p.score) },
      ]),

      barCategories: computed(() => service.pi().topProjects.map((p) => p.name)),

      barColors: computed(() => {
        const colors = themeService.isDark() ? getBarColorsDark() : getBarColorsLight();
        const count = service.pi().topProjects.length;
        return count > 0 ? colors.slice(0, count) : [...colors];
      }),

      barLegendItems: computed(() => {
        const colors = themeService.isDark() ? getBarColorsDark() : getBarColorsLight();
        return service.pi().topProjects.map((p, i) => ({
          name: p.name,
          color: colors[i % colors.length],
        }));
      }),

      pieSeries: computed(() => service.bonusPeriod().projectTypeSlices.map((s) => s.percentage)),

      pieLabels: computed(() => service.bonusPeriod().projectTypeSlices.map((s) => s.label)),

      pieColors: computed(() => {
        const colors = getPieColors();
        return service.bonusPeriod().projectTypeSlices.map((_, i) => colors[i % colors.length]);
      }),

      recentPis: computed(() => service.pi().recentPis),

      piStatusLabels: computed(() => PI_STATUS_LABELS),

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

      allPiPeriods: computed(() => service.pi().allPiPeriods),

      activePiCode: computed(() => service.pi().active?.code ?? null),
      activePiId: computed(() => service.pi().active?.id ?? null),

      allBonusPeriods: computed(() => service.bonusPeriod().allBonusPeriods),

      recentBonusPeriods: computed(() =>
        service.bonusPeriod().allBonusPeriods.slice(0, RECENT_PERIODS_LIMIT),
      ),

      justEndedBonusPeriodId: computed(() => service.bonusPeriod().active?.id ?? null),

      justEndedBonusPeriodCode: computed(() => service.bonusPeriod().active?.code ?? null),

      selectedBonusPiPeriod: computed(() => store.resolvedBonusPeriodPiId() ?? ''),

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

      bonusExpenditureDetail: computed((): BonusExpenditureDetail => {
        const trend = service.bonusWorkforceTrend();
        if (!trend) return EMPTY_BONUS_EXPENDITURE_DETAIL;
        const sorted = [...trend.monthlyTotals].sort((a, b) =>
          a.periodYear !== b.periodYear
            ? a.periodYear - b.periodYear
            : a.periodMonth - b.periodMonth,
        );
        return buildBonusDetailFromRows(sorted, trend.rows, (r) => r.headcount);
      }),

      bonusFteDetail: computed((): BonusExpenditureDetail => {
        const trend = service.bonusWorkforceTrend();
        if (!trend) return EMPTY_BONUS_EXPENDITURE_DETAIL;
        const sorted = [...trend.monthlyTotals].sort((a, b) =>
          a.periodYear !== b.periodYear
            ? a.periodYear - b.periodYear
            : a.periodMonth - b.periodMonth,
        );
        return buildBonusDetailFromRows(sorted, trend.rows, (r) => r.totalCapacity);
      }),

      /**
       * The Max Amount table shows what each row can earn in total (people x their max bonus), which
       * is `bonusAmount`. The report's `maxAmount` is only one person's rate, so adding it up would
       * not match the Grand Total card.
       */
      bonusMaxAmountDetail: computed((): BonusExpenditureDetail => {
        const report = service.bonusExpenditureReport();
        const trend = service.bonusWorkforceTrend();
        if (!report || !trend) return EMPTY_BONUS_EXPENDITURE_DETAIL;
        const sorted = [...trend.monthlyTotals].sort((a, b) =>
          a.periodYear !== b.periodYear
            ? a.periodYear - b.periodYear
            : a.periodMonth - b.periodMonth,
        );
        return buildBonusDetailFromRows(sorted, report.rows, (r) => r.bonusAmount);
      }),

      /**
       * Max Amount is money and every country has its own currency (Ghana in cedis, Rwanda in francs),
       * so with "All" selected it is shown per country instead of added together. Empty when a single
       * country is selected, because `bonusMaxAmountDetail` is already that country's table.
       */
      bonusMaxAmountCountryDetails: computed((): BonusCountryDetail[] => {
        const trend = service.bonusWorkforceTrend();
        const countryReports = service.bonusCountryReports();
        if (store.selectedBonusCountry() !== '' || !trend || countryReports.length === 0) return [];
        const sorted = [...trend.monthlyTotals].sort((a, b) =>
          a.periodYear !== b.periodYear
            ? a.periodYear - b.periodYear
            : a.periodMonth - b.periodMonth,
        );
        return countryReports.map((report) => ({
          country: report.country,
          label: bonusCountryLabel(report.country),
          detail: buildBonusDetailFromRows(sorted, report.rows, (r) => r.bonusAmount),
        }));
      }),
    };
  }),
  withMethods((store) => {
    const service = inject(DashboardService);
    const exportService = inject(BonusExpenditureExportService);
    const userService = inject(UserService);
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
      loadBonusComposition(bonusPeriodId: string | null): void {
        void service.fetchOverviewByBonusPeriod(bonusPeriodId);
      },
      loadTopProjectsForPi(piPeriodId: string | null): void {
        void service.fetchTopProjectsForPi(piPeriodId);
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
      async setBonusPeriod(id: string): Promise<void> {
        if (id === store.selectedBonusPeriod() && store.resolvedBonusPeriodPiId() !== null) return;
        patchState(store, { selectedBonusPeriod: id, resolvedBonusPeriodPiId: null });
        const piId = id ? await service.getBonusPeriodPiId(id) : null;
        patchState(store, { resolvedBonusPeriodPiId: piId });
      },
      setBonusPiDirect(piPeriodId: string | null): void {
        patchState(store, { selectedBonusPeriod: '', resolvedBonusPeriodPiId: piPeriodId });
      },
      setBonusCountry(country: string): void {
        patchState(store, { selectedBonusCountry: country });
      },
      setExportMenuOpen(open: boolean, pos?: { top: number; left: number }): void {
        patchState(store, (s) => ({
          exportDropdownOpen: open,
          exportMenuPosition: pos ?? s.exportMenuPosition,
        }));
      },
      closeExportDropdown(): void {
        patchState(store, { exportDropdownOpen: false });
      },
      activeBonusTableDetail(): GroupedDynamicDetail {
        const mode = store.bonusViewMode();
        let detail: BonusExpenditureDetail;
        if (mode === 'bonus-fte') {
          detail = store.bonusFteDetail();
        } else if (mode === 'max-amount') {
          detail = store.bonusMaxAmountDetail();
        } else {
          detail = store.bonusExpenditureDetail();
        }
        return {
          monthHeaders: detail.monthHeaders,
          grandTotalCounts: detail.grandTotalCounts,
          grandTotalPiTotal: detail.grandTotalPiTotal,
          groups: detail.groups.map((g: BonusExpenditureGroup) => ({
            category: g.category,
            label: g.categoryLabel,
            subtotalCounts: g.subtotalCounts,
            subtotalPiTotal: g.subtotalPiTotal,
            rows: g.rows.map((r) => ({
              id: r.id,
              badgeLabel: SENIORITY_BADGE_CONFIG[r.level].label,
              badgeClasses: `${BASE_BADGE_CLASSES} ${SENIORITY_BADGE_CONFIG[r.level].classes}`,
              counts: r.counts,
              piTotal: r.piTotal,
            })),
          })),
        };
      },
      async onExportFormat(format: BonusExportFormat): Promise<void> {
        patchState(store, { exportDropdownOpen: false });
        const piPeriodId = store.selectedBonusPiPeriod();
        if (!piPeriodId || store.exporting()) return;
        patchState(store, { exporting: true });
        try {
          const country = store.selectedBonusCountry();
          const countryLabel = country
            ? country.charAt(0).toUpperCase() + country.slice(1).toLowerCase()
            : 'All Countries';
          const isDeliveryCoach = userService.role() === UserRole.DeliveryCoach;
          let periodKind: 'PI' | 'BP';
          let periodCode: string;
          let period: string;
          if (isDeliveryCoach) {
            const pi = store.allPiPeriods().find((p) => p.id === piPeriodId);
            periodKind = 'PI';
            periodCode = pi?.code ?? piPeriodId;
            period = pi ? formatPiMonthRange(pi.startDate, pi.endDate) : '';
          } else {
            const bp = store.allBonusPeriods().find((b) => b.id === store.selectedBonusPeriod());
            periodKind = 'BP';
            periodCode = bp?.code ?? store.selectedBonusPeriod();
            period = bp ? formatPiMonthRange(bp.startDate, bp.endDate) : '';
          }
          const payload: BonusExportPayload = {
            periodKind,
            periodCode,
            period,
            country: countryLabel,
            headcountDetail: store.bonusExpenditureDetail(),
            fteDetail: store.bonusFteDetail(),
            maxAmountDetail: store.bonusMaxAmountDetail(),
            maxAmountCountryDetails: store.bonusMaxAmountCountryDetails(),
          };
          if (format === 'excel') await exportService.exportAsExcel(payload);
          else if (format === 'pdf') exportService.exportAsPdf(payload);
          else exportService.exportAsCsv(payload);
        } finally {
          patchState(store, { exporting: false });
        }
      },
    };
  }),
  withHooks({
    onInit() {
      inject(DashboardService).loadIfNeeded();
    },
  }),
);
