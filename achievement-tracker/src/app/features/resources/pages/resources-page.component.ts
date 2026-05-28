import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ClockItTabComponent } from '@resources/components/clock-it-tab/clock-it-tab.component';
import { EmployeesTabComponent } from '@resources/components/employees-tab/employees-tab.component';
import { ProjectsTabComponent } from '@resources/components/projects-tab/projects-tab.component';
import { RESOURCE_PAGE_TABS } from '@resources/data/resource-filter-options.data';
import { ResourcesStore } from '@store/resources.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ClockItService } from '@core/services/resources/clock-it.service';

@Component({
  selector: 'auts-resources-page',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    ClockItTabComponent,
    EmployeesTabComponent,
    ProjectsTabComponent,
  ],
  providers: [ResourcesStore, ProjectsService, EmployeesService, ClockItService],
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
