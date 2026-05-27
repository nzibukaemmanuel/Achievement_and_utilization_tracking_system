import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ClockItTabComponent } from '@resources/components/clock-it-tab/clock-it-tab.component';
import { EmployeesTabComponent } from '@resources/components/employees-tab/employees-tab.component';
import { ProjectsTabComponent } from '@resources/components/projects-tab/projects-tab.component';
import { RESOURCE_PAGE_TABS } from '@resources/data/resource-filter-options.data';
import { ResourcesStore } from '@store/resources.store';

@Component({
  selector: 'auts-resources-page',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    ClockItTabComponent,
    EmployeesTabComponent,
    ProjectsTabComponent,
  ],
  providers: [ResourcesStore],
  templateUrl: './resources-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent {
  protected readonly store = inject(ResourcesStore);
  protected readonly resourcePageTabs = RESOURCE_PAGE_TABS;
}
