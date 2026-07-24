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
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables } from 'chart.js';
import type { ChartData, ChartOptions, TooltipModel } from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import { DashboardStore } from '@store/dashboard.store';
import type {
  AllocationDetail,
  AllocationTableItem,
  BarTooltipState,
} from '@core/types/dashboard.types';
import type { TableColumn } from '@core/types/table.types';
import type { FilterOption } from '@core/types/filter-option.types';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import {
  INITIAL_BAR_TOOLTIP_STATE,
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
  PROJECT_CATEGORY_ROW_ORDER,
  PROJECT_CATEGORY_BADGE_CONFIG,
  BASE_BADGE_CLASSES,
  COUNTRY_OPTIONS,
} from '@core/data/dashboard.data';

Chart.register(...registerables, AnnotationPlugin, DataLabelsPlugin);

@Component({
  selector: 'auts-allocation-trends-tab',
  imports: [
    NgChartsModule,
    TableComponent,
    DropdownFilterComponent,
    ButtonComponent,
    CardComponent,
    IconComponent,
    TooltipComponent,
  ],
  templateUrl: './allocation-trends-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AllocationTrendsTabComponent {
  protected readonly store = inject(DashboardStore);
  private readonly _zone = inject(NgZone);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _themeService = inject(ThemeService);
  private readonly _userService = inject(UserService);

  /** Delivery Coach gets a direct PI filter in place of the BP filter (which then resolves to a PI internally for everyone else). */
  protected readonly canFilterByPi = computed(
    () => this._userService.role() === UserRole.DeliveryCoach,
  );

  protected readonly selectedBonusPeriod = signal('');
  protected readonly selectedCountry = signal('');
  protected readonly selectedPi = signal('');

  constructor() {
    const savedBp = localStorage.getItem('dashboard_alloc_bp');
    if (savedBp) this.selectedBonusPeriod.set(savedBp);

    effect(() => localStorage.setItem('dashboard_alloc_bp', this.selectedBonusPeriod()));

    const savedPi = localStorage.getItem('dashboard_alloc_pi');
    if (savedPi) this.selectedPi.set(savedPi);

    effect(() => localStorage.setItem('dashboard_alloc_pi', this.selectedPi()));

    // 'scroll' doesn't bubble, but a capture-phase listener on `document` still
    // catches it from the dashboard's scrollable ancestor (app-shell's <main>).
    const onScroll = () => this.onWindowScroll();
    document.addEventListener('scroll', onScroll, true);
    this._destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));

    // Defaults the BP filter to the just-ended Bonus Period, once resolved,
    // unless the user already has a persisted selection.
    effect(() => {
      if (this.canFilterByPi()) return;
      const periods = this.store.allBonusPeriods();
      if (periods.length) {
        const activeId = this.store.justEndedBonusPeriodId();
        const active = (activeId ? periods.find((bp) => bp.id === activeId) : null) ?? periods[0];
        if (active && !this.selectedBonusPeriod()) this.selectedBonusPeriod.set(active.id);
      }
    });

    // Defaults the PI filter to the current active PI, once resolved, unless
    // the user already has a persisted selection.
    effect(() => {
      if (!this.canFilterByPi()) return;
      const activeId = this.store.activePiId();
      if (activeId && !this.selectedPi()) this.selectedPi.set(activeId);
    });

    effect(() => {
      const filterId = this.workforceTrendFilterId();
      const country = this.selectedCountry();
      if (filterId) this.store.loadWorkforceTrend(filterId, country || null, null);
    });
  }

  protected readonly bonusPeriodOptions = computed((): FilterOption[] => [
    { value: '', label: 'Filter by BP' },
    ...this.store.allBonusPeriods().map((bp) => ({
      value: bp.id,
      label: `${bp.code} (${formatPiMonthRange(bp.startDate, bp.endDate)})`,
    })),
  ]);

  protected readonly piOptions = computed((): FilterOption[] => [
    { value: '', label: 'Filter by PI' },
    ...this.store.allPiPeriods().map((pi) => ({
      value: pi.id,
      label: `${pi.code} (${formatPiMonthRange(pi.startDate, pi.endDate)})`,
    })),
  ]);

  /** The id actually sent to the workforceTrend query: a real PI id for Delivery Coach's direct PI selection, or the selected Bonus Period's own id for everyone else — the backend's `piPeriodId` filter is actually keyed by the Bonus Period's id under the hood, not the linked PI period's id. */
  protected readonly workforceTrendFilterId = computed(() =>
    this.canFilterByPi() ? this.selectedPi() : this.selectedBonusPeriod(),
  );

  protected readonly countryOptions = computed((): FilterOption[] => [
    { value: '', label: 'All' },
    ...(this.store.bonusCountryOptions() ?? []),
  ]);

  protected readonly allocationChartSubtitle = computed((): string => {
    const pi = this.selectedPiPeriodInfo();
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

  /** The period shown in chart subtitles/headers: the selected PI for Delivery Coach, or the selected Bonus Period for everyone else — Allocation Trends data is Bonus-Period-scoped for those roles (see workforceTrendFilterId). */
  protected readonly selectedPiPeriodInfo = computed(
    (): { code: string; startDate: string; endDate: string | null } | null =>
      this.canFilterByPi()
        ? (this.store.allPiPeriods().find((p) => p.id === this.selectedPi()) ?? null)
        : (this.store.allBonusPeriods().find((bp) => bp.id === this.selectedBonusPeriod()) ?? null),
  );

  protected readonly selectedPeriodCode = computed(() => this.selectedPiPeriodInfo()?.code ?? '');

  protected readonly emptyFilterMessageSuffix = computed(() =>
    this.canFilterByPi() ? 'a PI' : 'a Bonus Period',
  );

  /** "PI Total"/"PI TOTAL HEADCOUNT" for Delivery Coach's direct PI selection, "BP Total"/"BP TOTAL HEADCOUNT" for everyone else — Allocation Trends data is Bonus-Period-scoped for those roles. */
  protected readonly periodTotalLabel = computed(() =>
    this.canFilterByPi() ? 'PI Total' : 'BP Total',
  );

  protected readonly allocationStatCards = computed(() => {
    const cards = this.store.allocationStatCards();
    if (this.canFilterByPi()) return cards;
    return cards.map((card) =>
      card.label === 'PI TOTAL HEADCOUNT' ? { ...card, label: 'BP TOTAL HEADCOUNT' } : card,
    );
  });

  protected readonly chartSubtitle = computed((): string => {
    const pi = this.selectedPiPeriodInfo();
    if (!pi) return '';
    const range = formatPiMonthRange(pi.startDate, pi.endDate);
    const mode = this.store.allocationViewMode();
    return mode === 'project'
      ? `Stacked by project. ${pi.code} (${range})`
      : `Stacked by position. ${pi.code} (${range})`;
  });

  // ── Allocation Detail table ────────────────────────────────────────────────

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
        header: this.canFilterByPi() ? 'PI TOTAL' : 'BP TOTAL',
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

  // ── Allocation Trends charts ───────────────────────────────────────────────

  private readonly _allocationColors = getAllocationColors();
  private readonly _allocationProjectColors = getAllocationProjectColors();

  protected readonly allocationBarTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);

  protected readonly allocationLegendItems = computed(() => {
    const mode = this.store.allocationViewMode();
    if (mode === 'project') {
      return [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        color: this._allocationProjectColors[i] ?? '#000',
      }));
    }
    return SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      color: this._allocationColors[i] ?? '#000',
    }));
  });

  protected readonly allocationBarData = computed((): ChartData<'bar'> => {
    const trend = this.store.workforceTrend();
    const mode = this.store.allocationViewMode();

    if (mode === 'project') {
      const emptyDatasets = [...PROJECT_CATEGORY_ROW_ORDER].map((cat, i) => ({
        label: PROJECT_CATEGORY_BADGE_CONFIG[cat]?.label ?? cat,
        data: [] as number[],
        backgroundColor: this._allocationProjectColors[i] ?? '#000',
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
        backgroundColor: this._allocationProjectColors[i] ?? '#000',
        borderRadius: 4,
        barThickness: 20,
        minBarLength: 2,
      }));
      return { labels, datasets };
    }

    const emptyDatasets = SENIORITY_ROW_ORDER.map((level, i) => ({
      label: SENIORITY_BADGE_CONFIG[level].label,
      data: [] as number[],
      backgroundColor: this._allocationColors[i] ?? '#000',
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
      backgroundColor: this._allocationColors[i] ?? '#000',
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
      getAllocationBarOptions(
        (chart, tooltip) => this.onAllocationBarTooltip(chart, tooltip),
        this._themeService.isDark(),
      ),
  );

  private onAllocationBarTooltip(chart: Chart, tooltip: TooltipModel<'bar'>): void {
    if (tooltip.opacity === 0) {
      this._zone.run(() =>
        this.allocationBarTooltipState.update((s) => ({ ...s, visible: false })),
      );
      return;
    }
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    this._zone.run(() => {
      this.allocationBarTooltipState.set({
        visible: true,
        name: String(dp.dataset.label ?? dp.label),
        value: dp.parsed.y ?? 0,
        top: rect.top + tooltip.caretY - 16,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  // ── Monthly Totals donut chart ─────────────────────────────────────────────

  protected readonly donutTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);
  protected readonly donutTooltipPosition = signal<'left' | 'right'>('right');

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

  protected readonly monthlyTotalsSubtitle = computed((): string => this.selectedPeriodCode());

  private onDonutTooltip(chart: Chart, tooltip: TooltipModel<'doughnut'>): void {
    if (tooltip.opacity === 0) {
      this._zone.run(() => this.donutTooltipState.update((s) => ({ ...s, visible: false })));
      return;
    }
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    const position = tooltip.caretX > chart.canvas.width / 2 ? 'right' : 'left';
    this._zone.run(() => {
      this.donutTooltipPosition.set(position);
      this.donutTooltipState.set({
        visible: true,
        name: String(dp.label),
        value: dp.parsed ?? 0,
        top: rect.top + tooltip.caretY,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  protected onWindowScroll(): void {
    this.allocationBarTooltipState.update((s) => (s.visible ? { ...s, visible: false } : s));
    this.donutTooltipState.update((s) => (s.visible ? { ...s, visible: false } : s));
  }
}
