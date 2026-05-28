import { ChangeDetectionStrategy, Component, HostListener, inject, OnInit } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableRowAction } from '@shared/types/table.types';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import { CONFIGURATIONS_FILTER_OPTIONS } from '@configurations/data/configurations-filter-options';
import {
  SCORING_FRAMEWORK_COLUMNS,
  SCORING_FRAMEWORK_STATUS_CONFIG,
} from '@configurations/data/scoring-framework-table.data';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ViewFrameworkModalComponent } from '@configurations/components/view-framework-modal/view-framework-modal.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { ScoringFramework } from '@configurations/types/scoring-framework.types';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ConfigurationsPageStore } from '@store/configurations-page.store';

@Component({
  selector: 'auts-configurations-page',
  imports: [
    ButtonComponent,
    SearchBarComponent,
    EmptyStateComponent,
    SpinnerComponent,
    BreadcrumbComponent,
    TableComponent,
    GlobalMetricsFilterComponent,
    ConfirmDeleteModalComponent,
    ViewFrameworkModalComponent,
    PaginationComponent,
  ],
  providers: [ConfigurationsPageStore],
  templateUrl: './configurations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent implements OnInit {
  protected readonly store = inject(ConfigurationsPageStore);
  private readonly frameworksService = inject(ScoringFrameworksService);

  public ngOnInit(): void {
    this.frameworksService.load();
  }

  protected readonly breadcrumbs: BreadcrumbItem[] = [{ label: 'Scoring Framework' }];
  protected readonly statusOptions = CONFIGURATIONS_FILTER_OPTIONS;
  protected readonly columns = SCORING_FRAMEWORK_COLUMNS;
  protected readonly statusConfig = SCORING_FRAMEWORK_STATUS_CONFIG;

  protected readonly rowActions: TableRowAction<ScoringFramework>[] = [
    { label: 'View', handler: (f) => this.store.openViewModal(f.id) },
    {
      label: 'Activate',
      handler: (f) => void this.store.activate(f.id),
      show: (f) => f.status === 'Deactivated',
    },
    {
      label: 'Deactivate',
      handler: (f) => void this.store.deactivate(f.id),
      show: (f) => f.status === 'Active',
    },
    { label: 'Delete', handler: (f) => this.store.openDeleteConfirm(f.id) },
  ];

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
