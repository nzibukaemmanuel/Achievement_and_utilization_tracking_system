import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { TableRowAction } from '@core/types/table.types';
import { GlobalMetricsFilterComponent } from '@pages/configurations/components/global-metrics-filter/global-metrics-filter.component';
import {
  CONFIGURATIONS_FILTER_OPTIONS,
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
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';

@Component({
  selector: 'auts-configurations-page',
  imports: [
    SearchBarComponent,
    EmptyStateComponent,
    SpinnerComponent,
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
  private readonly _frameworksService = inject(ScoringFrameworksService);
  private readonly _userService = inject(UserService);

  protected readonly isAdminOrDeliverCoach = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH),
  );

  public ngOnInit(): void {
    this._frameworksService.loadIfNeeded();
  }

  protected readonly statusOptions = CONFIGURATIONS_FILTER_OPTIONS;
  protected readonly columns = SCORING_FRAMEWORK_COLUMNS;
  protected readonly statusConfig = SCORING_FRAMEWORK_STATUS_CONFIG;

  protected readonly rowActions = computed((): TableRowAction<ScoringFramework>[] => [
    { label: 'View', handler: (f) => this.store.openViewModal(f.id) },
    {
      label: 'Duplicate and Edit',
      handler: (f) => this.store.navigateToDuplicate(f.id),
      show: () => this.isAdminOrDeliverCoach(),
    },
    {
      label: 'Activate',
      handler: (f) => this.store.openActivateConfirm(f.id),
      show: (f) => f.status === 'Deactivated' && this.isAdminOrDeliverCoach(),
    },
    {
      label: 'Delete',
      handler: (f) => this.store.openDeleteConfirm(f.id),
      show: () => this.isAdminOrDeliverCoach(),
    },
  ]);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
