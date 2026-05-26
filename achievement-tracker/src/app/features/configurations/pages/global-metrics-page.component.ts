import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  Signal,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import { GlobalMetric } from '@configurations/types/global-metric.types';
import { ToastService } from '@core/services/toast/toast.service';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { usePagination } from '@shared/utils/pagination.utils';
import { validateMetricName } from '@shared/utils/validators.utils';
import { GlobalMetricsService } from '@core/services/configurations/global-metrics.service';

@Component({
  selector: 'auts-global-metrics-page',
  imports: [
    ButtonComponent,
    PaginationComponent,
    SearchBarComponent,
    BreadcrumbComponent,
    TableComponent,
    EmptyStateComponent,
    SpinnerComponent,
    GlobalMetricsFilterComponent,
    AddModalComponent,
  ],
  templateUrl: './global-metrics-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsPageComponent {
  protected readonly metrics: Signal<readonly GlobalMetric[]> =
    inject(GlobalMetricsService).metrics;
  protected readonly loading: Signal<boolean> = inject(GlobalMetricsService).loading;

  protected readonly searchQuery = signal('');
  protected readonly selectedStatus = signal('');
  protected readonly editingRowId = signal<string | null>(null);
  protected readonly openMenuId = signal<string | null>(null);
  protected readonly showAddModal = signal(false);

  protected readonly filteredMetrics = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const status = this.selectedStatus();
    return this.metrics().filter((m) => {
      const matchesSearch = !query || m.name.toLowerCase().includes(query);
      const matchesStatus = !status || status === 'all' || m.status === status;
      return matchesSearch && matchesStatus;
    });
  });

  protected readonly pagination = usePagination(this.filteredMetrics, 6);

  protected readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Configurations', routerLink: '/configurations' },
    { label: 'Global Metrics' },
  ];

  protected readonly statusOptions = [
    { value: '', label: 'All' },
    { value: 'Active', label: 'Active' },
    { value: 'Deactivated', label: 'Deactivated' },
  ] as const;

  protected readonly columns: TableColumn<GlobalMetric>[] = [
    { header: 'Performance Metrics', cell: (m) => m.name, editable: true },
  ];

  protected readonly statusConfig: TableStatusConfig<GlobalMetric> = {
    value: (m) => m.status,
    activeValue: 'Active',
    activeClasses: 'border-green-200 bg-green-50 text-green-800',
    inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
  };

  protected readonly rowActions: TableRowAction<GlobalMetric>[] = [
    {
      label: 'Deactivate',
      handler: (m) => this.deactivateMetric(m.id),
      show: (m) => m.status === 'Active',
    },
  ];

  protected readonly validateMetricName = validateMetricName;

  private readonly globalMetricsService = inject(GlobalMetricsService);
  private readonly toast = inject(ToastService);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.openMenuId.set(null);
    }
  }

  protected onSearch(value: string): void {
    this.searchQuery.set(value);
    this.pagination.reset();
  }

  protected onStatusFilter(value: string): void {
    this.selectedStatus.set(value);
    this.pagination.reset();
  }

  protected createMetric(): void {
    this.showAddModal.set(true);
  }

  protected async onAddMetric(name: string): Promise<void> {
    try {
      await this.globalMetricsService.add(name);
      this.toast.success('Metric created successfully');
    } catch {
      this.toast.error('Failed to create metric.');
    } finally {
      this.showAddModal.set(false);
    }
  }

  protected async commitMetric(): Promise<void> {
    const id = this.editingRowId();
    if (!id) return;
    const metric = this.metrics().find((m) => m.id === id);
    if (!metric) return;
    try {
      await this.globalMetricsService.update(id, metric.name);
      this.toast.success('Metric updated successfully');
    } catch {
      this.toast.error('Failed to update metric.');
    } finally {
      this.editingRowId.set(null);
    }
  }

  protected updateMetricName(id: string, value: string): void {
    this.globalMetricsService.updateLocalName(id, value);
  }

  protected toggleMenu(metricId: string): void {
    this.openMenuId.set(this.openMenuId() === metricId ? null : metricId);
  }

  protected closeMenu(): void {
    this.openMenuId.set(null);
  }

  private async deactivateMetric(id: string): Promise<void> {
    try {
      await this.globalMetricsService.deactivate(id);
    } catch {
      this.toast.error('Failed to deactivate metric.');
    }
  }
}
