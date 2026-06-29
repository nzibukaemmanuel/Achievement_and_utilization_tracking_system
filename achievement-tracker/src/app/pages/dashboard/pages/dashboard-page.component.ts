import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  NgZone,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ThemeService } from '@core/services/theme/theme.service';
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables } from 'chart.js';
import type { ChartData, ChartOptions, TooltipModel } from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import type { GroupedDynamicDetail, TableColumn } from '@core/types/table.types';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { DashboardStore } from '@store/dashboard.store';
import type { DashboardTab, BonusViewMode } from '@core/types/store.types';
import { UserService } from '@core/services/user/user.service';
import { hasRole } from '@helpers/permissions';
import type {
  AllocationDetail,
  AllocationTableItem,
  BarTooltipState,
  BonusExpenditureDetail,
  BonusExportFormat,
  BonusExportPayload,
  BonusTableRow,
  DashboardPiRow,
} from '@core/types/dashboard.types';
import type { FilterOption } from '@core/types/filter-option.types';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import {
  INITIAL_BAR_TOOLTIP_STATE,
  getBarOptions,
  getPieOptions,
  PI_TABLE_COLUMNS,
  PI_TABLE_STATUS_CONFIG,
  DASHBOARD_TABS,
  MONTHLY_TOTALS_COLORS,
  MONTH_ABBR_TO_FULL,
  getAllocationColors,
  getAllocationProjectColors,
  getDonutColors,
  getDoughnutOptions,
  getAllocationBarOptions,
  SENIORITY_ROW_ORDER,
  SENIORITY_BADGE_CONFIG,
  MONTH_ABBR,
  formatAllocationMonth,
  formatPiMonthRange,
  BONUS_ELIGIBILITY_LABELS,
  BONUS_CATEGORY_ORDER,
  EMPTY_BONUS_EXPENDITURE_DETAIL,
  PROJECT_CATEGORY_ROW_ORDER,
  PROJECT_CATEGORY_BADGE_CONFIG,
  BASE_BADGE_CLASSES,
  COUNTRY_OPTIONS,
} from '@core/data/dashboard.data';
import { BonusExpenditureExportService } from '@core/services/bonus-expenditure/bonus-expenditure-export.service';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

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
    TooltipComponent,
  ],
  providers: [DashboardStore],
  host: { '(document:click)': 'onDocumentClick($event)' },
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly zone = inject(NgZone);
  private readonly themeService = inject(ThemeService);
  protected readonly store = inject(DashboardStore);
  private readonly userService = inject(UserService);
  private readonly bonusExportService = inject(BonusExpenditureExportService);
  protected readonly hasActivePi = computed(() => this.store.justEndedPiCode() !== null);

  protected readonly tabs = computed(() =>
    DASHBOARD_TABS.filter((tab) => hasRole(this.userService.role(), tab.allowedRoles)),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    const onScroll = (event: Event): void => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-export-dropdown]')) return;
      this.exportDropdownOpen.set(false);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));

    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    const allowedTabs = this.tabs().map((t) => t.value);
    if (tabParam && (allowedTabs as string[]).includes(tabParam)) {
      this.store.setTab(tabParam as DashboardTab);
    } else if (!allowedTabs.includes(this.store.activeTab())) {
      const firstAllowed = allowedTabs[0] as DashboardTab | undefined;
      if (firstAllowed) this.store.setTab(firstAllowed);
    }

    const savedOverviewPi = localStorage.getItem('dashboard_overview_pi');
    const savedAllocPi = localStorage.getItem('dashboard_alloc_pi');
    const savedBonusPi = localStorage.getItem('dashboard_bonus_pi');
    if (savedOverviewPi) this.selectedOverviewPiPeriod.set(savedOverviewPi);
    if (savedAllocPi) this.selectedPiPeriod.set(savedAllocPi);
    if (savedBonusPi) this.selectedBonusPiPeriod.set(savedBonusPi);

    effect(() => localStorage.setItem('dashboard_overview_pi', this.selectedOverviewPiPeriod()));
    effect(() => localStorage.setItem('dashboard_alloc_pi', this.selectedPiPeriod()));
    effect(() => localStorage.setItem('dashboard_bonus_pi', this.selectedBonusPiPeriod()));

    effect(() => {
      const periods = this.store.allPiPeriods();
      if (periods.length) {
        const activeCode = this.store.justEndedPiCode();
        const active =
          (activeCode ? periods.find((p) => p.code === activeCode) : null) ?? periods[0];
        if (active) {
          if (!this.selectedPiPeriod()) this.selectedPiPeriod.set(active.id);
          if (!this.selectedBonusPiPeriod()) this.selectedBonusPiPeriod.set(active.id);
        }
      }
    });

    effect(() => {
      const piPeriodId = this.selectedOverviewPiPeriod();
      this.store.loadOverview(piPeriodId || null);
    });

    effect(() => {
      const piPeriodId = this.selectedPiPeriod();
      if (piPeriodId) {
        this.store.loadTopProjects(piPeriodId);
      }
    });

    effect(() => {
      const piPeriodId = this.selectedPiPeriod();
      const country = this.selectedCountry();
      if (piPeriodId) {
        this.store.loadWorkforceTrend(piPeriodId, country || null, null);
      }
    });

    effect(() => {
      const piPeriodId = this.selectedBonusPiPeriod();
      const country = this.selectedBonusCountry();
      if (piPeriodId) {
        this.store.loadBonusExpenditure(piPeriodId, country || null);
      }
    });
  }

  protected readonly barTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);
  protected readonly allocationBarTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);
  protected readonly pieTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);
  protected readonly pieTooltipPosition = signal<'left' | 'right'>('right');
  protected readonly donutTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);
  protected readonly exporting = signal(false);
  protected readonly exportDropdownOpen = signal(false);
  protected readonly exportMenuPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  // ── Bar chart ─────────────────────────────────────────────────────────────

  protected readonly barData = computed(
    (): ChartData<'bar'> => ({
      labels: this.store.barCategories(),
      datasets: [
        {
          data: this.store.barSeries()[0]?.data ?? [],
          backgroundColor: this.store.barColors(),
          borderRadius: 0,
          barPercentage: 0.55,
          categoryPercentage: 1,
        },
      ],
    }),
  );

  protected readonly barOptions = computed(
    (): ChartOptions<'bar'> =>
      getBarOptions(
        (chart, tooltip) => this.onBarTooltip(chart, tooltip),
        this.themeService.isDark(),
      ),
  );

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
        top: rect.top + tooltip.caretY - 16,
        left: rect.left + tooltip.caretX,
      });
    });
  }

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
        top: rect.top + tooltip.caretY - 16,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  private onPieTooltip(chart: Chart, tooltip: TooltipModel<'pie'>): void {
    if (tooltip.opacity === 0) {
      this.zone.run(() => this.pieTooltipState.update((s) => ({ ...s, visible: false })));
      return;
    }
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    const position = tooltip.caretX > chart.canvas.width / 2 ? 'right' : 'left';
    this.zone.run(() => {
      this.pieTooltipPosition.set(position);
      this.pieTooltipState.set({
        visible: true,
        name: String(dp.label),
        value: dp.parsed ?? 0,
        top: rect.top + tooltip.caretY,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  private onDonutTooltip(chart: Chart, tooltip: TooltipModel<'doughnut'>): void {
    if (tooltip.opacity === 0) {
      this.zone.run(() => this.donutTooltipState.update((s) => ({ ...s, visible: false })));
      return;
    }
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    this.zone.run(() => {
      this.donutTooltipState.set({
        visible: true,
        name: String(dp.label),
        value: dp.parsed ?? 0,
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
          borderColor: this.themeService.isDark() ? '#222220' : '#fdfdfd',
          borderWidth: 3,
        },
      ],
    }),
  );

  protected readonly pieOptions = computed(
    (): ChartOptions<'pie'> => getPieOptions((chart, tooltip) => this.onPieTooltip(chart, tooltip)),
  );

  // ── Tabs ──────────────────────────────────────────────────────────────────────

  protected selectTab(tab: DashboardTab): void {
    this.store.setTab(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      replaceUrl: true,
    });
  }

  protected tabClass(tab: DashboardTab): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }

  // ── Overview filters ─────────────────────────────────────────────────────────

  protected readonly selectedOverviewPiPeriod = signal('');

  // ── Allocation Trends filters ─────────────────────────────────────────────────

  protected readonly selectedPiPeriod = signal('');
  protected readonly selectedCountry = signal('');

  protected readonly piPeriodOptions = computed((): FilterOption[] => {
    return [
      { value: '', label: 'Filter by PI' },
      ...this.store.allPiPeriods().map((pi) => ({
        value: pi.id,
        label: `${pi.code} (${formatPiMonthRange(pi.startDate, pi.endDate)})`,
      })),
    ];
  });

  protected readonly countryOptions = computed((): FilterOption[] => {
    const options = this.store.bonusCountryOptions() ?? [];
    return [{ value: '', label: 'All' }, ...options];
  });

  protected readonly allocationChartSubtitle = computed((): string => {
    const piId = this.selectedPiPeriod();
    if (!piId) return 'Stacked by position';
    const pi = this.store.allPiPeriods().find((p) => p.id === piId);
    if (!pi) return 'Stacked by position';
    const range = formatPiMonthRange(pi.startDate, pi.endDate);
    return `Stacked by position. ${pi.code} (${range})`;
  });

  protected readonly allocationCountryLabel = computed((): string => {
    const country = this.selectedCountry();
    if (!country) return 'All countries';
    return COUNTRY_OPTIONS.find((o) => o.value === country)?.label ?? country;
  });

  protected readonly isCountryFiltered = computed(() => !!this.selectedCountry());

  protected readonly selectedPiPeriodInfo = computed(
    () => this.store.allPiPeriods().find((p) => p.id === this.selectedPiPeriod()) ?? null,
  );

  protected readonly selectedPiCode = computed(() => this.selectedPiPeriodInfo()?.code ?? '');

  protected readonly chartSubtitle = computed((): string => {
    const pi = this.selectedPiPeriodInfo();
    if (!pi) return '';
    const range = formatPiMonthRange(pi.startDate, pi.endDate);
    const mode = this.store.allocationViewMode();
    return mode === 'project'
      ? `Stacked by project. ${pi.code} (${range})`
      : `Stacked by position. ${pi.code} (${range})`;
  });

  // ── Allocation Trends table ───────────────────────────────────────────────────

  protected readonly allocationDetail = computed((): AllocationDetail => {
    const trend = this.store.workforceTrend();
    const mode = this.store.allocationViewMode();
    if (!trend) return { monthHeaders: [], rows: [], monthlyTotals: [], grandTotal: 0 };

    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear === b.periodYear ? a.periodMonth - b.periodMonth : a.periodYear - b.periodYear,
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

  // ── Allocation Detail table (auts-table) ─────────────────────────────────────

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

  // ── Allocation Trends charts ──────────────────────────────────────────────────

  private readonly allocationColors = getAllocationColors();
  private readonly allocationProjectColors = getAllocationProjectColors();

  protected readonly allocationLegendItems = computed(() => {
    const mode = this.store.allocationViewMode();
    if (mode === 'project') {
      return [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        color: this.allocationProjectColors[i] ?? '#000',
      }));
    }
    return SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      color: this.allocationColors[i] ?? '#000',
    }));
  });

  protected readonly allocationBarData = computed((): ChartData<'bar'> => {
    const trend = this.store.workforceTrend();
    const mode = this.store.allocationViewMode();

    if (mode === 'project') {
      const emptyDatasets = [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        data: [] as number[],
        backgroundColor: this.allocationProjectColors[i] ?? '#000',
        borderRadius: 4,
        barThickness: 20,
        minBarLength: 2,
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
        backgroundColor: this.allocationProjectColors[i] ?? '#000',
        borderRadius: 4,
        barThickness: 20,
        minBarLength: 2,
      }));
      return { labels, datasets };
    }

    const emptyDatasets = SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      data: [] as number[],
      backgroundColor: this.allocationColors[i] ?? '#000',
      borderRadius: 4,
      barThickness: 20,
      minBarLength: 2,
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
      backgroundColor: this.allocationColors[i] ?? '#000',
      borderRadius: 4,
      barThickness: 20,
      minBarLength: 2,
    }));

    return { labels, datasets };
  });

  protected readonly hasAllocationData = computed(() =>
    this.allocationBarData().datasets.some((d) => (d.data as number[]).length > 0),
  );

  protected readonly allocationBarOptions = computed(
    (): ChartOptions<'bar'> =>
      getAllocationBarOptions((chart, tooltip) => this.onAllocationBarTooltip(chart, tooltip)),
  );

  protected readonly donutOptions = computed(
    (): ChartOptions<'doughnut'> =>
      getDoughnutOptions((chart, tooltip) => this.onDonutTooltip(chart, tooltip)),
  );

  protected readonly donutData = computed((): ChartData<'doughnut'> => {
    const trend = this.store.workforceTrend();
    const colors = getDonutColors();
    if (!trend?.monthlyTotals.length) {
      return { labels: [], datasets: [{ data: [], backgroundColor: colors, borderWidth: 0 }] };
    }
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear === b.periodYear ? a.periodMonth - b.periodMonth : a.periodYear - b.periodYear,
    );
    return {
      labels: sorted.map((m) => formatAllocationMonth(m.periodMonth, m.periodYear)),
      datasets: [{ data: sorted.map((m) => m.total), backgroundColor: colors, borderWidth: 0 }],
    };
  });

  protected readonly donutLegendItems = computed(() => {
    const trend = this.store.workforceTrend();
    const colors = getDonutColors();
    if (!trend?.monthlyTotals.length) return [];
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear === b.periodYear ? a.periodMonth - b.periodMonth : a.periodYear - b.periodYear,
    );
    return sorted.map((m, i) => ({
      month: formatAllocationMonth(m.periodMonth, m.periodYear),
      total: m.total,
      color: colors[i % colors.length] || '#000',
    }));
  });

  protected readonly piTotalHeadcount = computed(
    () => this.store.workforceTrend()?.piTotalHeadcount ?? 0,
  );

  protected readonly monthlyTotalsData = computed(
    (): ChartData<'doughnut'> => ({
      labels: this.allocationDetail().monthHeaders,
      datasets: [
        {
          data: this.allocationDetail().monthlyTotals,
          backgroundColor: MONTHLY_TOTALS_COLORS,
          borderWidth: 0,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          datalabels: { display: () => false } as any,
        },
      ],
    }),
  );

  protected readonly monthlyTotalsLegendItems = computed(() => {
    const detail = this.allocationDetail();
    return detail.monthHeaders.map((abbr, i) => ({
      month: MONTH_ABBR_TO_FULL[abbr] ?? abbr,
      total: detail.monthlyTotals[i] ?? 0,
      color: MONTHLY_TOTALS_COLORS[i] ?? '#000',
    }));
  });

  protected readonly monthlyTotalsSubtitle = computed((): string => {
    const piId = this.selectedPiPeriod();
    if (!piId) return '';
    const pi = this.store.allPiPeriods().find((p) => p.id === piId);
    return pi?.code ?? '';
  });

  // ── Bonus Expenditure filters ─────────────────────────────────────────────────

  protected readonly selectedBonusPiPeriod = signal('');
  protected readonly selectedBonusCountry = signal('');

  protected readonly bonusViewModes: readonly {
    label: string;
    value: BonusViewMode;
    icon: IconName;
  }[] = [
    { label: 'Headcount', value: 'headcount', icon: 'users' },
    { label: 'Bonus FTE', value: 'bonus-fte', icon: 'bar-chart-3' },
    { label: 'Max Amount', value: 'max-amount', icon: 'chart-no-axes-column-increasing' },
  ];

  protected toggleExportDropdown(event: Event): void {
    event.stopPropagation();
    if (!this.exportDropdownOpen()) {
      const btn = event.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      this.exportMenuPosition.set({
        top: rect.bottom + 4,
        left: rect.right - 224,
      });
    }
    this.exportDropdownOpen.update((v) => !v);
  }

  protected async onExportFormat(format: BonusExportFormat): Promise<void> {
    this.exportDropdownOpen.set(false);
    const piPeriodId = this.selectedBonusPiPeriod();
    if (!piPeriodId || this.exporting()) return;

    this.exporting.set(true);
    try {
      const pi = this.store.allPiPeriods().find((p) => p.id === piPeriodId);
      const payload: BonusExportPayload = {
        piPeriodCode: pi?.code ?? piPeriodId,
        period: pi ? formatPiMonthRange(pi.startDate, pi.endDate) : '',
        country: this.bonusCountryLabel(),
        headcountDetail: this.bonusExpenditureDetail(),
        fteDetail: this.bonusFteDetail(),
        maxAmountDetail: this.bonusMaxAmountDetail(),
      };
      if (format === 'excel') await this.bonusExportService.exportAsExcel(payload);
      else if (format === 'pdf') this.bonusExportService.exportAsPdf(payload);
      else this.bonusExportService.exportAsCsv(payload);
    } finally {
      this.exporting.set(false);
    }
  }

  // ── Bonus Expenditure table ───────────────────────────────────────────────────

  private buildBonusDetailFromRows<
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
    const monthHeaders = sortedMonths.map((m) =>
      (MONTH_ABBR[m.periodMonth - 1] ?? '').toUpperCase(),
    );

    const groups = BONUS_CATEGORY_ORDER.map((cat) => {
      const categoryLabel = BONUS_ELIGIBILITY_LABELS[cat] ?? cat;
      const tableRows: BonusTableRow[] = SENIORITY_ROW_ORDER.map((level) => {
        const counts = sortedMonths.map((month) =>
          rows
            .filter(
              (r) =>
                r.projectCategory === cat &&
                r.periodMonth === month.periodMonth &&
                r.periodYear === month.periodYear &&
                SENIORITY_CODE_TO_LEVEL[r.seniorityLevel] === level,
            )
            .reduce((sum, r) => sum + getValue(r), 0),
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

  protected readonly bonusExpenditureDetail = computed((): BonusExpenditureDetail => {
    const trend = this.store.bonusWorkforceTrend();
    if (!trend) return EMPTY_BONUS_EXPENDITURE_DETAIL;
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    return this.buildBonusDetailFromRows(sorted, trend.rows, (r) => r.headcount);
  });

  protected readonly bonusFteDetail = computed((): BonusExpenditureDetail => {
    const trend = this.store.bonusWorkforceTrend();
    if (!trend) return EMPTY_BONUS_EXPENDITURE_DETAIL;
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    return this.buildBonusDetailFromRows(sorted, trend.rows, (r) => r.totalCapacity);
  });

  protected readonly bonusMaxAmountDetail = computed((): BonusExpenditureDetail => {
    const report = this.store.bonusExpenditureReport();
    const trend = this.store.bonusWorkforceTrend();
    if (!report || !trend) return EMPTY_BONUS_EXPENDITURE_DETAIL;
    const sorted = [...trend.monthlyTotals].sort((a, b) =>
      a.periodYear !== b.periodYear ? a.periodYear - b.periodYear : a.periodMonth - b.periodMonth,
    );
    return this.buildBonusDetailFromRows(sorted, report.rows, (r) => r.maxAmount);
  });

  protected readonly activeBonusDetail = computed((): BonusExpenditureDetail => {
    const mode = this.store.bonusViewMode();
    if (mode === 'bonus-fte') return this.bonusFteDetail();
    if (mode === 'max-amount') return this.bonusMaxAmountDetail();
    return this.bonusExpenditureDetail();
  });

  protected readonly bonusValueFormatter = computed((): ((v: number) => string) => {
    const mode = this.store.bonusViewMode();
    if (mode === 'bonus-fte') return (v) => v.toFixed(1);
    if (mode === 'max-amount') return (v) => v.toLocaleString();
    return (v) => String(Math.round(v));
  });

  protected readonly activeBonusTableDetail = computed((): GroupedDynamicDetail => {
    const detail = this.activeBonusDetail();
    return {
      monthHeaders: detail.monthHeaders,
      grandTotalCounts: detail.grandTotalCounts,
      grandTotalPiTotal: detail.grandTotalPiTotal,
      groups: detail.groups.map((g) => ({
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
  });

  protected readonly bonusCountryLabel = computed((): string => {
    const country = this.selectedBonusCountry();
    if (!country) return 'All Countries';
    return country.charAt(0).toUpperCase() + country.slice(1).toLowerCase();
  });

  protected readonly bonusTableTitle = computed((): string => {
    const mode = this.store.bonusViewMode();
    const country = this.bonusCountryLabel();
    if (mode === 'bonus-fte') return `Bonus FTE by Position. ${country}`;
    if (mode === 'max-amount') return `Max Bonus Amount by Position. ${country}`;
    return `Headcount by Position. ${country}`;
  });

  // ── PI table config ──────────────────────────────────────────────────────────

  protected readonly columns = PI_TABLE_COLUMNS;
  protected readonly statusConfig = PI_TABLE_STATUS_CONFIG;

  protected navigateToPiDetail(pi: DashboardPiRow): void {
    void this.router.navigate(['/pi', pi.id]);
  }

  // ── Outside-click handler ────────────────────────────────────────────────────

  protected onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
    if (!target.closest('[data-export-dropdown]')) {
      this.exportDropdownOpen.set(false);
    }
  }

  protected navigateToPi(): void {
    void this.router.navigate(['/pi']);
  }
}
