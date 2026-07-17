import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  NgZone,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables } from 'chart.js';
import type { ChartData, ChartOptions, TooltipModel } from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DashboardStore } from '@store/dashboard.store';
import type { BarTooltipState, DashboardPiRow } from '@core/types/dashboard.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import type { FilterOption } from '@core/types/filter-option.types';
import type { OverviewTableMode } from '@core/types/store.types';
import {
  INITIAL_BAR_TOOLTIP_STATE,
  getBarOptions,
  getPieOptions,
  PI_TABLE_COLUMNS,
  PI_TABLE_STATUS_CONFIG,
  BP_TABLE_COLUMNS,
  BP_TABLE_STATUS_CONFIG,
  OVERVIEW_TABLE_MODES,
  formatPiMonthRange,
} from '@core/data/dashboard.data';

Chart.register(...registerables, AnnotationPlugin, DataLabelsPlugin);

@Component({
  selector: 'auts-overview-tab',
  imports: [
    NgChartsModule,
    TableComponent,
    DropdownFilterComponent,
    IconComponent,
    CardComponent,
    TooltipComponent,
    ButtonComponent,
  ],
  templateUrl: './overview-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverviewTabComponent {
  protected readonly store = inject(DashboardStore);
  private readonly _router = inject(Router);
  private readonly _zone = inject(NgZone);
  private readonly _themeService = inject(ThemeService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _userService = inject(UserService);

  /** Bonus Period figures (composition chart, BP filter/table, BP stat card) are Finance/Admin data — Delivery Coach only sees PI data. */
  protected readonly canViewBonusPeriodData = computed(() =>
    hasRole(this._userService.role(), ADMIN_ONLY),
  );

  protected readonly selectedOverviewBonusPeriod = signal('');
  protected readonly overviewTableMode = signal<OverviewTableMode>('pi');

  constructor() {
    const saved = localStorage.getItem('dashboard_overview_bp');
    if (saved) this.selectedOverviewBonusPeriod.set(saved);

    effect(() => localStorage.setItem('dashboard_overview_bp', this.selectedOverviewBonusPeriod()));

    // 'scroll' doesn't bubble, but a capture-phase listener on `document` still
    // catches it from the dashboard's scrollable ancestor (app-shell's <main>).
    const onScroll = () => this.onWindowScroll();
    document.addEventListener('scroll', onScroll, true);
    this._destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));

    // Defaults the BP filter to the just-ended Bonus Period, once resolved,
    // unless the user already has a persisted selection.
    effect(() => {
      if (!this.canViewBonusPeriodData()) return;
      const periods = this.store.allBonusPeriods();
      if (periods.length) {
        const activeId = this.store.justEndedBonusPeriodId();
        const active = (activeId ? periods.find((bp) => bp.id === activeId) : null) ?? periods[0];
        if (active && !this.selectedOverviewBonusPeriod()) {
          this.selectedOverviewBonusPeriod.set(active.id);
        }
      }
    });

    effect(() => {
      if (!this.canViewBonusPeriodData()) return;
      this.store.loadBonusComposition(this.selectedOverviewBonusPeriod() || null);
    });
  }

  protected readonly bonusPeriodOptions = computed((): FilterOption[] => [
    { value: '', label: 'Filter by BP' },
    ...this.store.allBonusPeriods().map((bp) => ({
      value: bp.id,
      label: `${bp.code} (${formatPiMonthRange(bp.startDate, bp.endDate)})`,
    })),
  ]);

  protected readonly selectedBonusPeriodCode = computed(
    () =>
      this.store.allBonusPeriods().find((bp) => bp.id === this.selectedOverviewBonusPeriod())
        ?.code ?? null,
  );

  protected readonly tableModes = computed(() =>
    this.canViewBonusPeriodData()
      ? OVERVIEW_TABLE_MODES
      : OVERVIEW_TABLE_MODES.filter((mode) => mode.value === 'pi'),
  );

  protected readonly visibleStatCards = computed(() =>
    this.canViewBonusPeriodData()
      ? this.store.statCards()
      : this.store.statCards().filter((card) => card.label !== 'JUST ENDED BONUS PERIOD'),
  );

  // ── Bar chart ──────────────────────────────────────────────────────────────

  protected readonly barTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);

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
        this._themeService.isDark(),
      ),
  );

  private onBarTooltip(chart: Chart, tooltip: TooltipModel<'bar'>): void {
    if (this.hideTooltipOnZeroOpacity(tooltip.opacity, this.barTooltipState)) return;
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    this._zone.run(() => {
      this.barTooltipState.set({
        visible: true,
        name: String(dp.label),
        value: dp.parsed.y ?? 0,
        top: rect.top + tooltip.caretY - 16,
        left: rect.left + tooltip.caretX,
      });
    });
  }

  // ── Pie chart ──────────────────────────────────────────────────────────────

  protected readonly pieTooltipState = signal<BarTooltipState>(INITIAL_BAR_TOOLTIP_STATE);
  protected readonly pieTooltipPosition = signal<'left' | 'right'>('right');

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

  protected readonly pieOptions = computed(
    (): ChartOptions<'pie'> => getPieOptions((chart, tooltip) => this.onPieTooltip(chart, tooltip)),
  );

  protected readonly pieSingleCategory = computed((): { label: string; value: number } | null => {
    const series = this.store.pieSeries();
    const total = series.reduce((a, b) => a + b, 0);
    const index = series.findIndex((v) => v === total && total > 0);
    if (index === -1) return null;
    return { label: this.store.pieLabels()[index] ?? '', value: series[index] };
  });

  private onPieTooltip(chart: Chart, tooltip: TooltipModel<'pie'>): void {
    if (this.hideTooltipOnZeroOpacity(tooltip.opacity, this.pieTooltipState)) return;
    const dp = tooltip.dataPoints?.[0];
    if (!dp) return;
    const rect = chart.canvas.getBoundingClientRect();
    // Anchor just past the slice's own label (centered overlay for a single 100%
    // slice, or the in-slice datalabel otherwise) instead of sitting on top of it.
    const arc = dp.element as unknown as { x: number; y: number; outerRadius?: number };
    const singleCategory = this.pieSingleCategory();
    const nudge = 10;
    let caretX: number;
    let caretY: number;
    if (singleCategory) {
      caretX = arc.x + nudge;
      caretY = arc.y;
    } else {
      const dx = tooltip.caretX - arc.x;
      const dy = tooltip.caretY - arc.y;
      const dist = Math.hypot(dx, dy) || 1;
      const scale = (dist + nudge) / dist;
      caretX = arc.x + dx * scale;
      caretY = arc.y + dy * scale;
    }
    const position = caretX > chart.canvas.width / 2 ? 'right' : 'left';
    this._zone.run(() => {
      this.pieTooltipPosition.set(position);
      this.pieTooltipState.set({
        visible: true,
        name: String(dp.label),
        value: dp.parsed ?? 0,
        top: rect.top + caretY,
        left: rect.left + caretX,
      });
    });
  }

  // ── PI / Bonus Period tables ─────────────────────────────────────────────────

  protected readonly columns = PI_TABLE_COLUMNS;
  protected readonly statusConfig = PI_TABLE_STATUS_CONFIG;
  protected readonly bpColumns = BP_TABLE_COLUMNS;
  protected readonly bpStatusConfig = BP_TABLE_STATUS_CONFIG;

  protected onWindowScroll(): void {
    this.barTooltipState.update((s) => (s.visible ? { ...s, visible: false } : s));
    this.pieTooltipState.update((s) => (s.visible ? { ...s, visible: false } : s));
  }

  private hideTooltipOnZeroOpacity(
    opacity: number,
    state: WritableSignal<BarTooltipState>,
  ): boolean {
    if (opacity !== 0) return false;
    this._zone.run(() => state.update((s) => ({ ...s, visible: false })));
    return true;
  }

  private readonly _overviewBaseRoute = computed(() =>
    this.overviewTableMode() === 'pi' ? '/pi' : '/bonus-period',
  );

  protected navigateToDetail(item: DashboardPiRow | BonusPeriodListItem): void {
    void this._router.navigate([this._overviewBaseRoute(), item.id]);
  }

  protected navigateToList(): void {
    void this._router.navigate([this._overviewBaseRoute()]);
  }

  protected setTableMode(mode: OverviewTableMode): void {
    this.overviewTableMode.set(mode);
  }
}
