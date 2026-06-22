import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  NgZone,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables } from 'chart.js';
import type { ChartData, ChartOptions, TooltipModel } from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import type { TableColumn } from '@shared/ui-kit/table/table.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import type { TableRowAction } from '@core/types/table.types';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DashboardStore } from '@store/dashboard.store';
import type { DashboardTab } from '@core/types/store.types';
import type {
  BarTooltipState,
  DashboardPiRow,
  AllocationDetail,
  AllocationTableItem,
} from '@core/types/dashboard.types';
import type { FilterOption } from '@core/types/filter-option.types';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import {
  INITIAL_BAR_TOOLTIP_STATE,
  getBarOptions,
  PIE_OPTIONS,
  PI_TABLE_COLUMNS,
  PI_TABLE_STATUS_CONFIG,
  DASHBOARD_TABS,
  getAllocationColors,
  getAllocationProjectColors,
  getDonutColors,
  DOUGHNUT_OPTIONS,
  ALLOCATION_BAR_OPTIONS,
  SENIORITY_BADGE_CONFIG,
  SENIORITY_ROW_ORDER,
  PROJECT_CATEGORY_ROW_ORDER,
  PROJECT_CATEGORY_BADGE_CONFIG,
  MONTH_ABBR,
  formatAllocationMonth,
  BASE_BADGE_CLASSES,
} from '@core/data/dashboard.data';
import { shortMonth } from '@helpers/date.utils';

Chart.register(...registerables, AnnotationPlugin, DataLabelsPlugin);

@Component({
  selector: 'auts-dashboard-page',
  imports: [
    NgChartsModule,
    TableComponent,
    DropdownFilterComponent,
    SpinnerComponent,
    IconComponent,
    CardComponent,
    ButtonComponent,
  ],
  providers: [DashboardStore],
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  protected readonly store = inject(DashboardStore);

  constructor() {
    effect(() => {
      const periods = this.store.allPiPeriods();
      if (periods.length && !this.selectedPiPeriod()) {
        const activeCode = this.store.activePiCode();
        const active =
          (activeCode ? periods.find((p) => p.code === activeCode) : null) ?? periods[0];
        if (active) this.selectedPiPeriod.set(active.id);
      }
    });

    effect(() => {
      const piPeriodId = this.selectedPiPeriod();
      const country = this.selectedCountry();
      if (piPeriodId) {
        this.store.loadWorkforceTrend(piPeriodId, country || null, null);
      }
    });
  }

  protected readonly barTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);

  // ── Bar chart ─────────────────────────────────────────────────────────────

  protected readonly barData = computed(
    (): ChartData<'bar'> => ({
      labels: this.store.barCategories(),
      datasets: [
        {
          data: this.store.barSeries()[0]?.data ?? [],
          backgroundColor: this.store.barColors(),
          borderRadius: 3,
          barPercentage: 0.5,
          categoryPercentage: 1,
        },
      ],
    }),
  );

  protected readonly barOptions = computed((): ChartOptions<'bar'> => {
    const data = this.store.barSeries()[0]?.data ?? [];
    return getBarOptions(data, (chart, tooltip) => this.onBarTooltip(chart, tooltip));
  });

  private onBarTooltip(chart: Chart, tooltip: TooltipModel<'bar'>): void {
    if (tooltip.opacity === 0) {
      this.zone.run(() => this.barTooltipState.update((s) => ({ ...s, visible: false })));
      return;
    }
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    this.zone.run(() => {
      this.barTooltipState.set({
        visible: true,
        name: String(dp.label),
        value: dp.parsed.y ?? 0,
        top: rect.top + tooltip.caretY,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  // ── Pie chart ─────────────────────────────────────────────────────────────

  protected readonly pieData = computed(
    (): ChartData<'pie'> => ({
      labels: this.store.pieLabels(),
      datasets: [
        {
          data: this.store.pieSeries(),
          backgroundColor: this.store.pieColors(),
          borderWidth: 0,
        },
      ],
    }),
  );

  protected readonly pieOptions = PIE_OPTIONS;

  // ── Tabs ──────────────────────────────────────────────────────────────────────

  protected readonly tabs = DASHBOARD_TABS;

  protected tabClass(tab: DashboardTab): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }

  // ── Allocation Trends filters ─────────────────────────────────────────────────

  protected readonly selectedPiPeriod = signal('');
  protected readonly selectedCountry = signal('');

  protected readonly piPeriodOptions = computed((): FilterOption[] => {
    return [
      { value: '', label: 'Filter by PI' },
      ...this.store.allPiPeriods().map((pi) => ({
        value: pi.id,
        label: `${pi.code} (${DashboardPageComponent.formatPiMonthRange(pi.startDate, pi.endDate)})`,
      })),
    ];
  });

  private static formatPiMonthRange(startDate: string, endDate: string | null): string {
    const start = shortMonth(startDate);
    if (!endDate) return start;
    return `${start}-${shortMonth(endDate)}`;
  }

  protected readonly countryOptions = computed((): FilterOption[] => [
    { value: '', label: 'All' },
    { value: 'GHANA', label: 'Ghana' },
    { value: 'RWANDA', label: 'Rwanda' },
  ]);

  protected readonly currentCountryLabel = computed((): string => {
    const val = this.selectedCountry();
    if (val === 'GHANA') return 'Ghana';
    if (val === 'RWANDA') return 'Rwanda';
    return 'All countries';
  });

  protected readonly isCountryFiltered = computed(() => !!this.selectedCountry());

  protected readonly selectedPiPeriodInfo = computed(
    () => this.store.allPiPeriods().find((p) => p.id === this.selectedPiPeriod()) ?? null,
  );

  protected readonly selectedPiCode = computed(() => this.selectedPiPeriodInfo()?.code ?? '');

  protected readonly chartSubtitle = computed((): string => {
    const pi = this.selectedPiPeriodInfo();
    if (!pi) return '';
    const range = DashboardPageComponent.formatPiMonthRange(pi.startDate, pi.endDate);
    const mode = this.store.allocationViewMode();
    return mode === 'project'
      ? `Stacked by project.${pi.code} (${range})`
      : `Stacked by position. ${pi.code} (${range})`;
  });

  // ── Allocation Trends table ───────────────────────────────────────────────────

  protected readonly allocationDetail = computed((): AllocationDetail => {
    const trend = this.store.workforceTrend();
    const mode = this.store.allocationViewMode();
    if (!trend) return { monthHeaders: [], rows: [], monthlyTotals: [], grandTotal: 0 };

    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    const monthHeaders = sorted.map((m) => (MONTH_ABBR[m.periodMonth - 1] ?? '').toUpperCase());
    const base = BASE_BADGE_CLASSES;

    if (mode === 'project') {
      const pivot = new Map<string, Map<string, number>>();
      for (const cat of PROJECT_CATEGORY_ROW_ORDER) pivot.set(cat, new Map());

      for (const row of trend.rows) {
        const cat = row.projectCategory;
        const monthKey = `${row.periodYear}-${row.periodMonth}`;
        const catMap = pivot.get(cat);
        if (!catMap) continue;
        catMap.set(monthKey, (catMap.get(monthKey) ?? 0) + row.headcount);
      }

      const rows = [...PROJECT_CATEGORY_ROW_ORDER].map((cat) => {
        const catMap = pivot.get(cat)!;
        const counts = sorted.map((m) => catMap.get(`${m.periodYear}-${m.periodMonth}`) ?? 0);
        const cfg = PROJECT_CATEGORY_BADGE_CONFIG[cat];
        return {
          key: cat,
          label: cfg?.label ?? cat,
          badgeClasses: `${base} ${cfg?.classes ?? ''}`,
          counts,
          piTotal: counts.reduce((a, b) => a + b, 0),
        };
      });

      return {
        monthHeaders,
        rows,
        monthlyTotals: sorted.map((m) => m.total),
        grandTotal: trend.piTotalHeadcount,
      };
    }

    const pivot = new Map<string, Map<string, number>>();
    for (const level of SENIORITY_ROW_ORDER) pivot.set(level, new Map());

    for (const row of trend.rows) {
      const level = SENIORITY_CODE_TO_LEVEL[row.seniorityLevel];
      if (!level) continue;
      const monthKey = `${row.periodYear}-${row.periodMonth}`;
      const levelMap = pivot.get(level);
      if (!levelMap) continue;
      levelMap.set(monthKey, (levelMap.get(monthKey) ?? 0) + row.headcount);
    }

    const rows = SENIORITY_ROW_ORDER.map((level) => {
      const levelMap = pivot.get(level)!;
      const counts = sorted.map((m) => levelMap.get(`${m.periodYear}-${m.periodMonth}`) ?? 0);
      const cfg = SENIORITY_BADGE_CONFIG[level];
      return {
        key: level,
        label: cfg.label,
        badgeClasses: `${base} ${cfg.classes}`,
        counts,
        piTotal: counts.reduce((a, b) => a + b, 0),
      };
    });

    return {
      monthHeaders,
      rows,
      monthlyTotals: sorted.map((m) => m.total),
      grandTotal: trend.piTotalHeadcount,
    };
  });

  // ── Allocation Trends charts ──────────────────────────────────────────────────

  private readonly allocationColors = getAllocationColors();
  private readonly allocationProjectColors = getAllocationProjectColors();

  protected readonly allocationLegendItems = computed(() => {
    const mode = this.store.allocationViewMode();
    if (mode === 'project') {
      return [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        color: (this.allocationProjectColors[i] ?? '#000') as string,
      }));
    }
    return SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      color: (this.allocationColors[i] ?? '#000') as string,
    }));
  });

  protected readonly allocationBarData = computed((): ChartData<'bar'> => {
    const trend = this.store.workforceTrend();
    const mode = this.store.allocationViewMode();

    if (mode === 'project') {
      const emptyDatasets = [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        data: [] as number[],
        backgroundColor: (this.allocationProjectColors[i] ?? '#000') as string,
        borderRadius: 4,
        barThickness: 20,
      }));
      if (!trend) return { labels: [], datasets: emptyDatasets };
      const labels = trend.monthlyTotals.map((m) =>
        formatAllocationMonth(m.periodMonth, m.periodYear),
      );
      const datasets = [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        data: trend.monthlyTotals.map((m) =>
          trend.rows
            .filter(
              (r) =>
                r.periodMonth === m.periodMonth &&
                r.periodYear === m.periodYear &&
                r.projectCategory === cat,
            )
            .reduce((sum, r) => sum + r.headcount, 0),
        ),
        backgroundColor: (this.allocationProjectColors[i] ?? '#000') as string,
        borderRadius: 4,
        barThickness: 20,
      }));
      return { labels, datasets };
    }

    const emptyDatasets = SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      data: [] as number[],
      backgroundColor: (this.allocationColors[i] ?? '#000') as string,
      borderRadius: 4,
      barThickness: 20,
    }));

    if (!trend) return { labels: [], datasets: emptyDatasets };

    const labels = trend.monthlyTotals.map((m) =>
      formatAllocationMonth(m.periodMonth, m.periodYear),
    );
    const datasets = SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      data: trend.monthlyTotals.map((m) =>
        trend.rows
          .filter(
            (r) =>
              r.periodMonth === m.periodMonth &&
              r.periodYear === m.periodYear &&
              SENIORITY_CODE_TO_LEVEL[r.seniorityLevel] === level,
          )
          .reduce((sum, r) => sum + r.headcount, 0),
      ),
      backgroundColor: (this.allocationColors[i] ?? '#000') as string,
      borderRadius: 4,
      barThickness: 20,
    }));

    return { labels, datasets };
  });

  protected readonly hasAllocationData = computed(() =>
    this.allocationBarData().datasets.some((d) => (d.data as number[]).length > 0),
  );

  protected readonly allocationBarTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);

  private onAllocationBarTooltip(chart: Chart, tooltip: TooltipModel<'bar'>): void {
    if (tooltip.opacity === 0) {
      this.zone.run(() => this.allocationBarTooltipState.update((s) => ({ ...s, visible: false })));
      return;
    }
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    this.zone.run(() => {
      this.allocationBarTooltipState.set({
        visible: true,
        name: String(dp.dataset.label ?? dp.label),
        value: dp.parsed.y ?? 0,
        top: rect.top + tooltip.caretY,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  protected readonly allocationBarOptions = computed(
    (): ChartOptions<'bar'> => ({
      ...ALLOCATION_BAR_OPTIONS,
      plugins: {
        ...ALLOCATION_BAR_OPTIONS.plugins,
        tooltip: {
          enabled: false,
          external: ({ chart, tooltip }) =>
            this.onAllocationBarTooltip(chart, tooltip as TooltipModel<'bar'>),
        },
      },
    }),
  );

  protected readonly donutData = computed((): ChartData<'doughnut'> => {
    const trend = this.store.workforceTrend();
    const colors = getDonutColors() as string[];
    if (!trend?.monthlyTotals.length) {
      return { labels: [], datasets: [{ data: [], backgroundColor: colors, borderWidth: 0 }] };
    }
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    return {
      labels: sorted.map((m) => formatAllocationMonth(m.periodMonth, m.periodYear)),
      datasets: [{ data: sorted.map((m) => m.total), backgroundColor: colors, borderWidth: 0 }],
    };
  });

  protected readonly donutLegendItems = computed(() => {
    const trend = this.store.workforceTrend();
    const colors = getDonutColors() as string[];
    if (!trend?.monthlyTotals.length) return [];
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    return sorted.map((m, i) => ({
      month: formatAllocationMonth(m.periodMonth, m.periodYear),
      total: m.total,
      color: colors[i % colors.length] ?? '#000',
    }));
  });

  protected readonly piTotalHeadcount = computed(
    () => this.store.workforceTrend()?.piTotalHeadcount ?? 0,
  );

  protected readonly donutOptions = DOUGHNUT_OPTIONS;
  protected readonly donutColors = getDonutColors() as string[];

  // ── Allocation Detail table ──────────────────────────────────────────────────

  protected readonly allocationTableItems = computed(() =>
    this.allocationDetail().rows.map((row) => ({ ...row, id: row.key })),
  );

  protected readonly allocationTableColumns = computed((): TableColumn<AllocationTableItem>[] => {
    const detail = this.allocationDetail();
    return [
      {
        kind: 'badge' as const,
        header: 'Group',
        cell: (row) => ({ label: row.label, classes: row.badgeClasses }),
      },
      ...detail.monthHeaders.map((month, i) => ({
        kind: 'text' as const,
        header: month,
        cell: (row: AllocationTableItem) => String(row.counts[i] ?? 0),
      })),
      {
        kind: 'text' as const,
        header: 'PI TOTAL',
        cell: (row: AllocationTableItem) => String(row.piTotal),
        cellClass: () => 'font-semibold',
      },
    ];
  });

  protected readonly allocationTableFooter = computed((): string[] | null => {
    const detail = this.allocationDetail();
    if (!detail.monthHeaders.length) return null;
    return ['Monthly Total', ...detail.monthlyTotals.map(String), String(detail.grandTotal)];
  });

  // ── PI table config ──────────────────────────────────────────────────────────

  protected readonly columns = PI_TABLE_COLUMNS;
  protected readonly statusConfig = PI_TABLE_STATUS_CONFIG;

  protected readonly rowActions = computed((): readonly TableRowAction<DashboardPiRow>[] => [
    { label: 'View', handler: (pi) => void this.router.navigate(['/pi', pi.id]) },
  ]);

  // ── Outside-click handler ────────────────────────────────────────────────────

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }

  protected navigateToPi(): void {
    void this.router.navigate(['/pi']);
  }
}
