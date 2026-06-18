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
import type { Context as DataLabelsContext } from 'chartjs-plugin-datalabels';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import type { TableColumn, TableRowAction, TableStatusConfig } from '@core/types/table.types';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { DashboardStore } from '@store/dashboard.store';
import type { BarTooltipState, DashboardPiRow } from '@core/types/dashboard.types';
import { PI_STATUS_LABELS } from '@core/data/pi.data';
import { formatStartDate } from '@helpers/date.utils';
import { cssVar } from '@helpers/css-var.utils';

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

  protected readonly barTooltipState = signal<BarTooltipState>({
    visible: false,
    name: '',
    value: 0,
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
          borderRadius: 3,
          barPercentage: 0.5,
          categoryPercentage: 1,
        },
      ],
    }),
  );

  protected readonly barOptions = computed((): ChartOptions<'bar'> => {
    const data = this.store.barSeries()[0]?.data ?? [];
    const avg = data.length ? Math.round(data.reduce((sum, v) => sum + v, 0) / data.length) : 0;

    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      animation: { duration: 400 },
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: false,
          external: ({ chart, tooltip }) =>
            this.onBarTooltip(chart, tooltip as TooltipModel<'bar'>),
        },
        datalabels: { display: false },
        annotation: {
          annotations: data.length
            ? {
                avgLine: {
                  type: 'line' as const,
                  yMin: avg,
                  yMax: avg,
                  borderColor: cssVar('--color-teal-400'),
                  borderWidth: 2,
                  borderDash: [5, 5],
                },
              }
            : {},
        },
      },
      scales: {
        x: { display: false },
        y: {
          min: 0,
          max: 100,
          ticks: {
            stepSize: 25,
            callback: (val) => `${val}%`,
            color: cssVar('--color-brandDarkBlue'),
            font: { family: 'Inter, sans-serif', size: 14, weight: 500 },
          },
          grid: { color: cssVar('--color-brandDarkBlue-50') },
          border: { display: false },
        },
      },
    };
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

  protected readonly pieOptions: ChartOptions<'pie'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.parsed}%`,
        },
      },
      datalabels: {
        color: '#ffffff',
        anchor: 'center',
        align: 'center',
        font: { family: 'Inter, sans-serif', size: 11, weight: 600 },
        formatter: (value: number, ctx: DataLabelsContext) => {
          const label = String(ctx.chart.data.labels?.[ctx.dataIndex] ?? '');
          return [...label.split(' '), `${value}%`];
        },
        display: (ctx: DataLabelsContext): boolean => {
          const vals = ctx.dataset.data as number[];
          const total = vals.reduce((a, b) => a + (b as number), 0);
          return total > 0 && ((vals[ctx.dataIndex] as number) / total) * 360 >= 15;
        },
      },
    },
  };

  // ── PI table config ──────────────────────────────────────────────────────────

  protected readonly columns: readonly TableColumn<DashboardPiRow>[] = [
    { header: 'Name', cell: (pi) => pi.code },
    { header: 'Date Created', cell: (pi) => formatStartDate(pi.createdAt || pi.startDate) },
  ];

  protected readonly statusConfig: TableStatusConfig<DashboardPiRow> = {
    value: (pi) => PI_STATUS_LABELS[pi.status] ?? pi.status,
    activeValue: 'Active',
    activeClasses: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
    inactiveClasses: 'bg-brandGray-50 border-brandGray-100 text-brandGray-800',
    classesMap: {
      Active: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
      Upcoming: 'bg-brandWarning-50 border-brandWarning-100 text-brandWarning-800',
      Computing: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
      Finalized: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
    },
  };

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
