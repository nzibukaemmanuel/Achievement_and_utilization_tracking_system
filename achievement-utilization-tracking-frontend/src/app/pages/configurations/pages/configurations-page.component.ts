import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import { FrameworkStatus } from '@core/enums/framework-status.enum';
import { ScoringFramework } from '@core/types/configuration.types';
import { ConfigurationsPageStore } from '@store/configurations-page.store';
import { UserService } from '@core/services/user/user.service';
import { buildFrameworkListQuery } from '@helpers/framework-list-url.utils';
import { ADMIN_AND_DELIVERY_COACH, ADMIN_ONLY, hasRole } from '@helpers/permissions';

const DEACTIVATE_BLOCKED_REASON =
  'Cannot deactivate: this framework is used by a PI period that is not completed.';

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
export class ConfigurationsPageComponent {
  protected readonly store = inject(ConfigurationsPageStore);
  private readonly _userService = inject(UserService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  constructor() {
    // Keep the URL in step with the selections so a reload or shared link shows the same list.
    effect(() => {
      const queryParams = buildFrameworkListQuery({
        search: this.store.searchQuery(),
        status: this.store.selectedStatus(),
        page: this.store.currentPage(),
        pageSize: this.store.pageSize(),
      });
      untracked(() => {
        void this._router.navigate([], {
          relativeTo: this._route,
          queryParams,
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      });
    });
  }

  protected readonly canModifyFrameworks = computed(() =>
    hasRole(this._userService.role(), ADMIN_ONLY),
  );

  /** Admin and Delivery Coach may activate a framework; only Admin may change or remove one. */
  protected readonly canActivateFrameworks = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH),
  );

  protected readonly statusOptions = CONFIGURATIONS_FILTER_OPTIONS;
  protected readonly columns = SCORING_FRAMEWORK_COLUMNS;
  protected readonly statusConfig = SCORING_FRAMEWORK_STATUS_CONFIG;

  protected readonly rowActions = computed((): TableRowAction<ScoringFramework>[] => [
    { label: 'View', handler: (f) => this.store.openViewModal(f.id) },
    {
      label: 'Duplicate',
      handler: (f) => this.store.navigateToDuplicate(f.id),
      show: () => this.canModifyFrameworks(),
    },
    {
      label: 'Activate',
      handler: (f) => this.store.openActivateConfirm(f.id),
      show: (f) => f.status === FrameworkStatus.Deactivated && this.canActivateFrameworks(),
    },
    {
      label: 'Deactivate',
      handler: (f) => this.store.openDeactivateConfirm(f.id),
      show: (f) => f.status === FrameworkStatus.Active && this.canActivateFrameworks(),
      // The backend refuses to deactivate a framework while a PI that is not completed uses it.
      disabled: (f) => this.store.isFrameworkInUnfinishedPi(f.id),
      disabledReason: () => DEACTIVATE_BLOCKED_REASON,
    },
    {
      label: 'Delete',
      handler: (f) => this.store.openDeleteConfirm(f.id),
      show: () => this.canModifyFrameworks(),
      // The backend refuses to delete a framework while a PI period still uses it.
      disabled: (f) => this.store.isFrameworkInUse(f.id),
      danger: true,
    },
  ]);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.store.closeMenu();
    }
  }
}
