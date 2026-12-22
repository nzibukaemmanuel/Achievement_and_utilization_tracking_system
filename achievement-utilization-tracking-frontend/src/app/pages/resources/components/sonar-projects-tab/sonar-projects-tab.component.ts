import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { take } from 'rxjs';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { SONAR_LINKED_FILTER_OPTIONS, SONAR_PROJECT_COLUMNS } from '@core/data/resource.data';
import type { SonarProject } from '@core/types/sonar-project.types';
import type { TableRowAction } from '@core/types/table.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { LinkProjectComponent } from './link-project/link-project.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';

@Component({
  selector: 'auts-sonar-projects-tab',
  imports: [
    EmptyStateComponent,
    TableComponent,
    DropdownFilterComponent,
    SearchBarComponent,
    LinkProjectComponent,
    ButtonComponent,
    IconComponent,
    PaginationComponent,
    SpinnerComponent,
  ],
  templateUrl: './sonar-projects-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SonarProjectsTabComponent implements OnInit {
  protected readonly svc = inject(SonarProjectsService);
  private readonly _userSvc = inject(UserService);
  private readonly _route = inject(ActivatedRoute);
  protected readonly linkedFilterOptions = SONAR_LINKED_FILTER_OPTIONS;
  protected readonly columns = SONAR_PROJECT_COLUMNS;
  protected readonly openMenuId = signal<string | null>(null);
  protected readonly canWrite = computed(() =>
    hasRole(this._userSvc.role(), ADMIN_AND_DELIVERY_COACH),
  );

  protected readonly disabledSonarIds = computed(() =>
    this.svc
      .tableRows()
      .filter((sp) => sp.linkedProjectId !== null)
      .map((sp) => sp.id),
  );

  protected readonly rowActions = computed((): readonly TableRowAction<SonarProject>[] => {
    if (!this.canWrite()) return [];
    return [
      {
        label: 'Unlink project',
        handler: (sp) => void this.svc.unlinkProject(sp.id),
        show: (sp) => !!sp.linkedProjectId,
      },
      {
        label: 'View Scoring Metrics',
        handler: (sp) => {
          window.open(sp.sonarUrl!, '_blank');
        },
      },
    ];
  });

  public ngOnInit(): void {
    this._route.queryParams.pipe(take(1)).subscribe((params) => {
      const projectFilter = params['projectFilter'] as string | undefined;
      const projectName = params['projectName'] as string | undefined;
      const returnUrl = params['returnUrl'] as string | undefined;
      if (projectFilter) {
        this.svc.pendingLinkProjectId.set(projectFilter);
        this.svc.pendingLinkProjectName.set(projectName ?? null);
        this.svc.pendingReturnUrl.set(returnUrl ?? null);
      }
    });
  }

  protected onMenuToggle(id: string): void {
    this.openMenuId.set(this.openMenuId() === id ? null : id);
  }

  protected onMenuClose(): void {
    this.openMenuId.set(null);
  }
}
