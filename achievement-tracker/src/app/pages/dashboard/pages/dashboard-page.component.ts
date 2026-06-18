import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  NgZone,
  computed,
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
import type { TableRowAction } from '@core/types/table.types';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { DashboardStore } from '@store/dashboard.store';
import type { BarTooltipState, DashboardPiRow } from '@core/types/dashboard.types';
import {
  INITIAL_BAR_TOOLTIP_STATE,
  getBarOptions,
  PIE_OPTIONS,
  PI_TABLE_COLUMNS,
  PI_TABLE_STATUS_CONFIG,
} from '@core/data/dashboard.data';

Chart.register(...registerables, AnnotationPlugin, DataLabelsPlugin);

@Component({
  selector: 'auts-dashboard-page',
  imports: [NgChartsModule, TableComponent, SpinnerComponent, IconComponent, CardComponent],
  providers: [DashboardStore],
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  protected readonly store = inject(DashboardStore);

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
