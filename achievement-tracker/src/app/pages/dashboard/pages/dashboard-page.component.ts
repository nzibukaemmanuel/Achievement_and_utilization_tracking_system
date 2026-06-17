import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgApexchartsModule } from 'ng-apexcharts';
import type {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexLegend,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
} from 'ng-apexcharts';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import type { TableColumn, TableRowAction, TableStatusConfig } from '@core/types/table.types';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { DashboardStore } from '@store/dashboard.store';
import type { DashboardPiRow } from '@core/types/dashboard.types';
import { PI_STATUS_LABELS } from '@core/data/pi.data';
import { formatStartDate } from '@helpers/date.utils';

@Component({
  selector: 'auts-dashboard-page',
  imports: [NgApexchartsModule, TableComponent, SpinnerComponent, IconComponent],
  providers: [DashboardStore],
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly router = inject(Router);
  protected readonly store = inject(DashboardStore);

  // ── Bar chart static config ──────────────────────────────────────────────────

  protected readonly barChartConfig: ApexChart = {
    type: 'bar',
    height: 220,
    toolbar: { show: false },
    fontFamily: 'Inter, sans-serif',
    animations: { enabled: true },
  };

  protected readonly barPlotOptions: ApexPlotOptions = {
    bar: { distributed: true, borderRadius: 3, columnWidth: '50%' },
  };

  protected readonly barDataLabels: ApexDataLabels = { enabled: false };

  protected readonly barYAxis: ApexYAxis = {
    max: 100,
    min: 0,
    tickAmount: 4,
    labels: {
      formatter: (val: number) => `${val}%`,
      style: {
        colors: ['#08283b'],
        fontFamily: 'Inter, sans-serif',
        fontSize: '14px',
        fontWeight: 500,
      },
    },
    axisBorder: { show: false },
    axisTicks: { show: false },
    tooltip: { enabled: false },
  };

  protected readonly barGrid: ApexGrid = {
    show: true,
    borderColor: '#e6eaeb',
    strokeDashArray: 4,
    yaxis: { lines: { show: true } },
    xaxis: { lines: { show: false } },
    padding: { top: 24, bottom: 0, left: 0, right: 0 },
  };

  protected readonly barLegendConfig: ApexLegend = { show: false };
  protected readonly barStroke: ApexStroke = { show: false };
  protected readonly barFill: ApexFill = { opacity: 1 };
  protected readonly barTooltip: ApexTooltip = {
    y: { formatter: (val: number) => `${val}%` },
    theme: 'light',
    shared: false,
    intersect: true,
  };

  // ── Pie chart static config ──────────────────────────────────────────────────

  protected readonly pieChartConfig: ApexChart = {
    type: 'pie',
    height: 260,
    toolbar: { show: false },
    fontFamily: 'Inter, sans-serif',
    animations: { enabled: true },
  };

  protected readonly pieDataLabels: ApexDataLabels = {
    enabled: true,
    formatter: (
      _val: unknown,
      opts: { w: { config: { series: number[] } }; seriesIndex: number },
    ) => `${opts.w.config.series[opts.seriesIndex]}%`,
    style: {
      fontFamily: 'Inter, sans-serif',
      fontWeight: '600',
      fontSize: '11px',
      colors: ['#ffffff'],
    },
    dropShadow: { enabled: false },
  };

  protected readonly pieLegend: ApexLegend = {
    show: true,
    position: 'bottom',
    horizontalAlign: 'center',
    fontFamily: 'Inter, sans-serif',
    fontSize: '12px',
    markers: { size: 6 } as ApexLegend['markers'],
    itemMargin: { horizontal: 8 },
  };

  protected readonly pieTooltip: ApexTooltip = {
    y: { formatter: (val: number) => `${val}%` },
    theme: 'light',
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

  // ── Dynamic chart bindings ───────────────────────────────────────────────────

  protected get barSeries(): ApexAxisChartSeries {
    return this.store.barSeries() as ApexAxisChartSeries;
  }

  protected get pieSeries(): ApexNonAxisChartSeries {
    return this.store.pieSeries();
  }

  protected get barXAxis(): ApexXAxis {
    return {
      categories: this.store.barCategories(),
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
    };
  }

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
