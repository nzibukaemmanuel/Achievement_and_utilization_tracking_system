import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { ResourcesStore } from '@store/resources.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, ADMIN_AND_STAFFING, hasRole } from '@helpers/permissions';
import type { TabItem } from '@core/types/tab-nav.types';
import type { ResourcePageTab } from '@core/types/resource.types';

@Component({
  selector: 'auts-resources-page',
  imports: [RouterOutlet, TabNavComponent, ButtonComponent, SpinnerComponent],
  providers: [
    ResourcesStore,
    ProjectsService,
    EmployeesService,
    ClockItService,
    SonarProjectsService,
    StakeholdersService,
  ],
  templateUrl: './resources-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent {
  protected readonly store = inject(ResourcesStore);
  protected readonly sonarSvc = inject(SonarProjectsService);
  protected readonly stakeholdersSvc = inject(StakeholdersService);

  private readonly _router = inject(Router);
  private readonly _userSvc = inject(UserService);

  private readonly _activeUrl = toSignal(
    this._router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this._router.url),
    ),
    { initialValue: this._router.url },
  );

  protected readonly canSeeSonarTab = computed(() =>
    hasRole(this._userSvc.role(), ADMIN_AND_DELIVERY_COACH),
  );
  protected readonly canSeeStakeholdersTab = computed(() =>
    hasRole(this._userSvc.role(), ADMIN_AND_DELIVERY_COACH),
  );
  protected readonly canSeeClockItTab = computed(() =>
    hasRole(this._userSvc.role(), ADMIN_AND_STAFFING),
  );
  protected readonly canWriteSonar = this.canSeeSonarTab;

  protected readonly isProjects = computed(() => this._activeUrl().includes('/resources/projects'));
  protected readonly isEmployees = computed(() =>
    this._activeUrl().includes('/resources/employees'),
  );
  protected readonly isClockIt = computed(() => this._activeUrl().includes('/resources/clock-it'));
  protected readonly isSonarProjects = computed(() =>
    this._activeUrl().includes('/resources/sonar-projects'),
  );
  protected readonly isStakeholders = computed(() =>
    this._activeUrl().includes('/resources/stakeholders'),
  );

  protected readonly activeTab = computed((): ResourcePageTab => {
    if (this.isEmployees()) return 'employees';
    if (this.isClockIt()) return 'clock-it';
    if (this.isSonarProjects()) return 'sonar-projects';
    if (this.isStakeholders()) return 'stakeholders';
    return 'projects';
  });

  constructor() {
    effect(() => {
      void this.store.loadTab(this.activeTab());
    });
  }

  protected readonly tabs = computed<TabItem[]>(() => [
    { label: 'Projects', route: 'projects' },
    { label: 'Clock-IT Data', route: 'clock-it', visible: this.canSeeClockItTab() },
    { label: 'Employees', route: 'employees' },
    { label: 'Sonar Projects', route: 'sonar-projects', visible: this.canSeeSonarTab() },
    { label: 'Stakeholders', route: 'stakeholders', visible: this.canSeeStakeholdersTab() },
  ]);
}
