import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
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
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { GlobalMetricsStore } from '@store/global-metrics.store';
import { validateMetricName } from '@core/validators/string.validators';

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
  providers: [GlobalMetricsStore],
  templateUrl: './global-metrics-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsPageComponent {
  protected readonly store = inject(GlobalMetricsStore);
  protected readonly validateMetricName = validateMetricName;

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
      handler: (m) => void this.store.activate(m.id),
      show: (m) => m.status === 'Deactivated',
    },
    {
      label: 'Deactivate',
      handler: (m) => void this.store.deactivate(m.id),
      show: (m) => m.status === 'Active',
    },
  ];

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
