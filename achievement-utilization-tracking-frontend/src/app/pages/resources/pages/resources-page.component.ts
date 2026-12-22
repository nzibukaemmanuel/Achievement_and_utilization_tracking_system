import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { ResourcesStore } from '@store/resources.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ArmServicesService } from '@core/services/resources/arm-services.service';
import { UserService } from '@core/services/user/user.service';
import { toLocalIsoDate } from '@helpers/date.utils';
import { ADMIN_AND_DELIVERY_COACH, ADMIN_AND_STAFFING, hasRole } from '@helpers/permissions';
import type { TabItem } from '@core/types/tab-nav.types';
import type { ClockItSyncRange, ResourcePageTab } from '@core/types/resource.types';

@Component({
  selector: 'auts-resources-page',
  imports: [
    RouterOutlet,
    TabNavComponent,
    ButtonComponent,
    SpinnerComponent,
    DatePickerComponent,
    IconComponent,
  ],
  providers: [
    ResourcesStore,
    ProjectsService,
    EmployeesService,
    ClockItService,
    SonarProjectsService,
    StakeholdersService,
    ArmServicesService,
  ],
  templateUrl: './resources-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent {
  protected readonly store = inject(ResourcesStore);
  protected readonly sonarSvc = inject(SonarProjectsService);
  protected readonly stakeholdersSvc = inject(StakeholdersService);
  protected readonly armSvc = inject(ArmServicesService);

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

  protected readonly syncFrom = signal<Date | null>(null);
  protected readonly syncTo = signal<Date | null>(null);

  /** Both dates as "yyyy-MM-dd", or null when no dates are picked (the backend then syncs its default range). */
  protected readonly syncRange = computed((): ClockItSyncRange | null => {
    const from = this.syncFrom();
    const to = this.syncTo();
    return from && to ? { from: toLocalIsoDate(from), to: toLocalIsoDate(to) } : null;
  });

  /** True when only one date is picked, or the start date is after the end date. */
  protected readonly syncRangeInvalid = computed(() => {
    const from = this.syncFrom();
    const to = this.syncTo();
    if (!from && !to) return false;
    const range = this.syncRange();
    return range === null || range.from > range.to;
  });

  protected readonly syncRangeHint = computed(() => {
    if (!this.syncRangeInvalid()) return null;
    return this.syncRange() === null
      ? 'Pick both dates, or clear them to sync the default range.'
      : 'The start date must not be after the end date.';
  });

  protected syncClockIt(): void {
    void this.store.syncClockItData(this.syncRange());
  }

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
  protected readonly canSeeArmServicesTab = this.canSeeSonarTab;

  protected readonly isProjects = computed(() => this._activeUrl().includes('/resources/projects'));
  protected readonly isEmployees = computed(() =>
    this._activeUrl().includes('/resources/employees'),
  );
  protected readonly isClockIt = computed(() => this._activeUrl().includes('/resources/clock-it'));
  protected readonly isSonarProjects = computed(() =>
    this._activeUrl().includes('/resources/sonar-projects'),
  );
  protected readonly isArmServices = computed(() =>
    this._activeUrl().includes('/resources/arm-services'),
  );
  protected readonly isStakeholders = computed(() =>
    this._activeUrl().includes('/resources/stakeholders'),
  );

  protected readonly activeTab = computed((): ResourcePageTab => {
    if (this.isEmployees()) return 'employees';
    if (this.isClockIt()) return 'clock-it';
    if (this.isSonarProjects()) return 'sonar-projects';
    if (this.isArmServices()) return 'arm-services';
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
    { label: 'ARM Services', route: 'arm-services', visible: this.canSeeArmServicesTab() },
    { label: 'Stakeholders', route: 'stakeholders', visible: this.canSeeStakeholdersTab() },
  ]);
}
