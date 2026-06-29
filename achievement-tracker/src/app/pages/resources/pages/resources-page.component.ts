import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { ClockItTabComponent } from '@pages/resources/components/clock-it-tab/clock-it-tab.component';
import { EmployeesTabComponent } from '@pages/resources/components/employees-tab/employees-tab.component';
import { ProjectsTabComponent } from '@pages/resources/components/projects-tab/projects-tab.component';
import { SonarProjectsTabComponent } from '@pages/resources/components/sonar-projects-tab/sonar-projects-tab.component';
import { ResourcesStore } from '@store/resources.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { RESOURCE_PAGE_TABS } from '@core/data/resource.data';
import type { ResourcePageTab } from '@core/types/resource.types';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, ADMIN_AND_STAFFING, hasRole } from '@helpers/permissions';

const ALL_TABS = new Set<ResourcePageTab>(['projects', 'clock-it', 'employees', 'sonar-projects']);

@Component({
  selector: 'auts-resources-page',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    ClockItTabComponent,
    EmployeesTabComponent,
    ProjectsTabComponent,
    SonarProjectsTabComponent,
  ],
  providers: [
    ResourcesStore,
    ProjectsService,
    EmployeesService,
    ClockItService,
    SonarProjectsService,
  ],
  templateUrl: './resources-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent implements OnInit {
  protected readonly store = inject(ResourcesStore);
  protected readonly sonarSvc = inject(SonarProjectsService);

  private readonly userSvc = inject(UserService);
  private readonly route = inject(ActivatedRoute);

  protected readonly canSeeSonarTab = computed(() =>
    hasRole(this.userSvc.role(), ADMIN_AND_DELIVERY_COACH),
  );
  protected readonly canSeeClockItTab = computed(() =>
    hasRole(this.userSvc.role(), ADMIN_AND_STAFFING),
  );
  protected readonly canWriteSonar = this.canSeeSonarTab;
  protected readonly visibleTabs = computed(() =>
    RESOURCE_PAGE_TABS.filter(
      (t) =>
        (t.id !== 'sonar-projects' || this.canSeeSonarTab()) &&
        (t.id !== 'clock-it' || this.canSeeClockItTab()),
    ),
  );

  public ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const tabParam = params.get('tab') as ResourcePageTab | null;
    const isVisible = (tab: ResourcePageTab) =>
      ALL_TABS.has(tab) &&
      (tab !== 'sonar-projects' || this.canSeeSonarTab()) &&
      (tab !== 'clock-it' || this.canSeeClockItTab());
    const initialTab = tabParam && isVisible(tabParam) ? tabParam : this.store.activeTab();
    const projectFilter = params.get('projectFilter');
    const projectName = params.get('projectName');
    const returnUrl = params.get('returnUrl');
    void this.store.activateTab(initialTab).then(() => {
      if (projectFilter && initialTab === 'sonar-projects') {
        if (this.sonarSvc.linkedProjectOptions().some((o) => o.value === projectFilter)) {
          void this.sonarSvc.onProjectFilter(projectFilter);
        }
        if (projectName) {
          this.sonarSvc.pendingLinkProjectId.set(projectFilter);
          this.sonarSvc.pendingLinkProjectName.set(projectName);
          this.sonarSvc.pendingReturnUrl.set(returnUrl);
        }
      }
    });
  }
}
