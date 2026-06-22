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
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';

const VALID_TABS = new Set<ResourcePageTab>([
  'projects',
  'clock-it',
  'employees',
  'sonar-projects',
]);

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
  protected readonly resourcePageTabs = RESOURCE_PAGE_TABS;
  protected readonly canWriteSonar = computed(() =>
    hasRole(this.userSvc.role(), ADMIN_AND_DELIVERY_COACH),
  );

  private readonly userSvc = inject(UserService);
  private readonly route = inject(ActivatedRoute);

  public ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const tabParam = params.get('tab') as ResourcePageTab | null;
    const initialTab = tabParam && VALID_TABS.has(tabParam) ? tabParam : this.store.activeTab();
    const projectFilter = params.get('projectFilter');
    void this.store.activateTab(initialTab).then(() => {
      if (
        projectFilter &&
        this.sonarSvc.linkedProjectOptions().some((o) => o.value === projectFilter)
      ) {
        void this.sonarSvc.onProjectFilter(projectFilter);
      }
    });
  }
}
