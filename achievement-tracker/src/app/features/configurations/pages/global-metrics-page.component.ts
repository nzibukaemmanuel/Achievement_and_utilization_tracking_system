import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import { GlobalMetric } from '@configurations/types/global-metric.types';
import { INITIAL_GLOBAL_METRICS } from '@configurations/data/global-metrics.data';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { AddGlobalMetricModalComponent } from '@configurations/components/add-global-metric-modal/add-global-metric-modal.component';
import { AvailableMetricsService } from '@configurations/services/available-metrics.service';
import { ToastService } from '@core/services/toast.service';

@Component({
  selector: 'auts-global-metrics-page',
  imports: [
    IconComponent,
    BreadcrumbComponent,
    TableComponent,
    GlobalMetricsFilterComponent,
    ConfirmDeleteModalComponent,
    AddGlobalMetricModalComponent,
  ],
  templateUrl: './global-metrics-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsPageComponent {
  protected readonly metrics = signal<GlobalMetric[]>([...INITIAL_GLOBAL_METRICS]);
  protected readonly searchQuery = signal('');
  protected readonly selectedStatus = signal('');
  protected readonly editingRowId = signal<string | null>(null);
  protected readonly openMenuId = signal<string | null>(null);
  protected readonly pendingDeleteId = signal<string | null>(null);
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
      label: 'Activate',
      handler: (m) => this.activateMetric(m.id),
      show: (m) => m.status === 'Deactivated',
    },
    {
      label: 'Deactivate',
      handler: (m) => this.deactivateMetric(m.id),
      show: (m) => m.status === 'Active',
    },
    { label: 'Delete', handler: (m) => this.pendingDeleteId.set(m.id) },
  ];

  private readonly availableMetricsService = inject(AvailableMetricsService);
  private readonly toast = inject(ToastService);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.openMenuId.set(null);
    }
  }

  protected onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected createMetric(): void {
    this.showAddModal.set(true);
  }

  protected onAddMetric(name: string): void {
    const id = `metric-${Date.now()}`;
    this.metrics.update((list) => [...list, { id, name, status: 'Active' }]);
    this.availableMetricsService.add({ id, name });
    this.showAddModal.set(false);
    this.toast.success('Metric created successfully');
  }

  protected commitMetric(): void {
    const id = this.editingRowId();
    if (!id) return;
    const isNew = id.startsWith('new-metric-');
    this.editingRowId.set(null);

    if (isNew) {
      const metric = this.metrics().find((m) => m.id === id);
      if (!metric?.name.trim()) {
        this.metrics.update((list) => list.filter((m) => m.id !== id));
        return;
      }
      this.toast.success('Metric created successfully');
    } else {
      this.toast.success('Metric updated successfully');
    }
  }

  protected updateMetricName(id: string, value: string): void {
    this.metrics.update((list) => list.map((m) => (m.id === id ? { ...m, name: value } : m)));
  }

  protected toggleMenu(metricId: string): void {
    this.openMenuId.set(this.openMenuId() === metricId ? null : metricId);
  }

  protected closeMenu(): void {
    this.openMenuId.set(null);
  }

  protected confirmDelete(): void {
    const id = this.pendingDeleteId();
    if (id) {
      this.deleteMetric(id);
      this.toast.success('Metrics deleted successfully');
    }
    this.pendingDeleteId.set(null);
  }

  private activateMetric(id: string): void {
    this.metrics.update((list) => list.map((m) => (m.id === id ? { ...m, status: 'Active' } : m)));
  }

  private deactivateMetric(id: string): void {
    this.metrics.update((list) =>
      list.map((m) => (m.id === id ? { ...m, status: 'Deactivated' } : m)),
    );
  }

  private deleteMetric(id: string): void {
    this.metrics.update((list) => list.filter((m) => m.id !== id));
  }
}
