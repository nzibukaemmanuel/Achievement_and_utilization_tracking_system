import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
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
  protected readonly resourcePageTabs = RESOURCE_PAGE_TABS;

  public ngOnInit(): void {
    void this.store.activateTab(this.store.activeTab());
  }
}
