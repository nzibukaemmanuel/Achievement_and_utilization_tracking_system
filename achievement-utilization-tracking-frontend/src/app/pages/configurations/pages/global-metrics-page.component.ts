import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@core/types/table.types';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { GlobalMetricsFilterComponent } from '@pages/configurations/components/global-metrics-filter/global-metrics-filter.component';
import { GlobalMetric } from '@core/types/configuration.types';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { GlobalMetricsStore } from '@store/global-metrics.store';
import { validateMetricName } from '@helpers/string.validators';
import { isMandatoryMetric } from '@helpers/framework.validators';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';

// PI Objectives and Stakeholders Satisfaction can't be activated, deactivated or edited: the backend refuses any update to them.

@Component({
  selector: 'auts-global-metrics-page',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    PaginationComponent,
    SearchBarComponent,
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

  public readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Scoring Framework', routerLink: '/configurations' },
    { label: 'Global Metric' },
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
      disabled: (m) => m.status === 'Active' || isMandatoryMetric(m.name),
    },
    {
      label: 'Deactivate',
      handler: (m) => void this.store.deactivate(m.id),
      disabled: (m) => m.status === 'Deactivated' || isMandatoryMetric(m.name),
    },
  ];

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
