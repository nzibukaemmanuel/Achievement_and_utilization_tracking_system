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
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import type { TableRowAction } from '@core/types/table.types';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DashboardStore } from '@store/dashboard.store';
import type { DashboardTab } from '@core/types/store.types';
import type { BarTooltipState, DashboardPiRow } from '@core/types/dashboard.types';
import type { FilterOption } from '@core/types/filter-option.types';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import {
  INITIAL_BAR_TOOLTIP_STATE,
  getBarOptions,
  PIE_OPTIONS,
  PI_TABLE_COLUMNS,
  PI_TABLE_STATUS_CONFIG,
  DASHBOARD_TABS,
  ALLOCATION_ROLE_LABELS,
  getAllocationColors,
  getDonutColors,
  DOUGHNUT_OPTIONS,
  ALLOCATION_BAR_OPTIONS,
  SENIORITY_BADGE_CONFIG,
  SENIORITY_ROW_ORDER,
  formatAllocationMonth,
  type AllocationDetail,
} from '@core/data/dashboard.data';
import type { SeniorityLevel } from '@core/types/seniority-level.types';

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
    effect(
      () => {
        const periods = this.store.allPiPeriods();
        if (periods.length && !this.selectedPiPeriod()) {
          const activeCode = this.store.activePiCode();
          const active =
            (activeCode ? periods.find((p) => p.code === activeCode) : null) ?? periods[0];
          if (active) this.selectedPiPeriod.set(active.id);
        }
      },
      { allowSignalWrites: true },
    );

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
    const MONTHS = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const start = MONTHS[parseInt(startDate.slice(5, 7), 10) - 1] ?? '';
    if (!endDate) return start;
    const end = MONTHS[parseInt(endDate.slice(5, 7), 10) - 1] ?? '';
    return `${start}-${end}`;
  }

  protected readonly countryOptions = computed((): FilterOption[] => {
    return [{ value: '', label: 'Filter by country' }];
  });

  // ── Allocation Trends table ───────────────────────────────────────────────────

  protected readonly SENIORITY_BADGE_CONFIG = SENIORITY_BADGE_CONFIG;

  protected readonly allocationDetail = computed((): AllocationDetail => {
    const trend = this.store.workforceTrend();
    if (!trend) return { monthHeaders: [], rows: [], monthlyTotals: [], grandTotal: 0 };

    const MONTH_ABBR = [
      'JAN',
      'FEB',
      'MAR',
      'APR',
      'MAY',
      'JUN',
      'JUL',
      'AUG',
      'SEP',
      'OCT',
      'NOV',
      'DEC',
    ];
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    const monthHeaders = sorted.map((m) => MONTH_ABBR[m.periodMonth - 1] ?? '');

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
      return { level, counts, piTotal: counts.reduce((a, b) => a + b, 0) };
    });

    return {
      monthHeaders,
      rows,
      monthlyTotals: sorted.map((m) => m.total),
      grandTotal: trend.piTotalHeadcount,
    };
  });

  protected badgeClass(level: SeniorityLevel): string {
    return `inline-flex items-center justify-center rounded-md px-3 py-0.5 font-inter text-sm font-medium ${SENIORITY_BADGE_CONFIG[level].classes}`;
  }

  // ── Allocation Trends charts ──────────────────────────────────────────────────

  private readonly allocationColors = getAllocationColors();

  protected readonly allocationLegendItems = ALLOCATION_ROLE_LABELS.map((label, i) => ({
    label,
    color: (this.allocationColors[i] ?? '#000') as string,
  }));

  protected readonly allocationBarData = computed((): ChartData<'bar'> => {
    const trend = this.store.workforceTrend();
    const emptyDatasets = ALLOCATION_ROLE_LABELS.map((label, i) => ({
      label,
      data: [] as number[],
      backgroundColor: (this.allocationColors[i] ?? '#000') as string,
      borderRadius: 3,
      barPercentage: 0.8,
      categoryPercentage: 0.7,
    }));

    if (!trend) return { labels: [], datasets: emptyDatasets };

    const labels = trend.monthlyTotals.map((m) =>
      formatAllocationMonth(m.periodMonth, m.periodYear),
    );

    const datasets = ALLOCATION_ROLE_LABELS.map((label, i) => ({
      label,
      data: trend.monthlyTotals.map((m) =>
        trend.rows
          .filter(
            (r) =>
              r.periodMonth === m.periodMonth &&
              r.periodYear === m.periodYear &&
              SENIORITY_CODE_TO_LEVEL[r.seniorityLevel] === label,
          )
          .reduce((sum, r) => sum + r.headcount, 0),
      ),
      backgroundColor: (this.allocationColors[i] ?? '#000') as string,
      borderRadius: 3,
      barPercentage: 0.8,
      categoryPercentage: 0.7,
    }));

    return { labels, datasets };
  });

  protected readonly hasAllocationData = computed(() =>
    this.allocationBarData().datasets.some((d) => (d.data as number[]).length > 0),
  );

  protected readonly allocationBarOptions = ALLOCATION_BAR_OPTIONS;

  protected readonly donutData = computed(
    (): ChartData<'doughnut'> => ({
      labels: this.store.pieLabels(),
      datasets: [
        {
          data: this.store.pieSeries(),
          backgroundColor: getDonutColors() as string[],
          borderWidth: 0,
        },
      ],
    }),
  );

  protected readonly donutOptions = DOUGHNUT_OPTIONS;
  protected readonly donutColors = getDonutColors() as string[];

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
