import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { TableRowAction } from '@core/types/table.types';
import { GlobalMetricsFilterComponent } from '@pages/configurations/components/global-metrics-filter/global-metrics-filter.component';
import { CONFIGURATIONS_FILTER_OPTIONS } from '@core/data/configurations.data';
import {
  SCORING_FRAMEWORK_COLUMNS,
  SCORING_FRAMEWORK_STATUS_CONFIG,
} from '@core/data/configurations.data';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { ViewFrameworkModalComponent } from '@pages/configurations/components/view-framework-modal/view-framework-modal.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { ScoringFramework } from '@core/types/configuration.types';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ConfigurationsPageStore } from '@store/configurations-page.store';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';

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
    ModalComponent,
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
  private readonly userService = inject(UserService);

  protected readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));
  protected readonly adminOnly = ADMIN_ONLY;

  public ngOnInit(): void {
    this.frameworksService.load();
  }

  protected readonly breadcrumbs: BreadcrumbItem[] = [{ label: 'Scoring Framework' }];
  protected readonly statusOptions = CONFIGURATIONS_FILTER_OPTIONS;
  protected readonly columns = SCORING_FRAMEWORK_COLUMNS;
  protected readonly statusConfig = SCORING_FRAMEWORK_STATUS_CONFIG;

  protected readonly rowActions = computed((): TableRowAction<ScoringFramework>[] => [
    { label: 'View', handler: (f) => this.store.openViewModal(f.id) },
    {
      label: 'Activate',
      handler: (f) => this.store.openActivateConfirm(f.id),
      show: (f) => f.status === 'Deactivated' && this.isAdmin(),
    },
    {
      label: 'Delete',
      handler: (f) => this.store.openDeleteConfirm(f.id),
      show: () => this.isAdmin(),
    },
  ]);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
