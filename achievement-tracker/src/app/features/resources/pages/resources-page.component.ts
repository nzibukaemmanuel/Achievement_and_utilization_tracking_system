import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  Signal,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ClockItTabComponent } from '@resources/components/clock-it-tab/clock-it-tab.component';
import { EmployeesTabComponent } from '@resources/components/employees-tab/employees-tab.component';
import { ProjectsTabComponent } from '@resources/components/projects-tab/projects-tab.component';
import { RESOURCE_PAGE_TABS } from '@resources/data/resource-filter-options.data';
import type { Project, BonusEligibility } from '@resources/types/project.types';
import type { Employee } from '@resources/types/employee.types';
import type { ClockItEntry } from '@resources/types/clock-it.types';
import type { ResourcePageTab } from '@resources/types/resource.types';
import type { FilterOption } from '@shared/types/filter-option';
import { ResourceService } from '@core/services/resources/resource.service';

@Component({
  selector: 'auts-resources-page',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    ClockItTabComponent,
    EmployeesTabComponent,
    ProjectsTabComponent,
  ],
  templateUrl: './resources-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent implements OnInit {
  protected readonly allProjects: Signal<readonly Project[]> = inject(ResourceService).allProjects;
  protected readonly allEmployees: Signal<readonly Employee[]> =
    inject(ResourceService).allEmployees;
  protected readonly allClockItEntries: Signal<readonly ClockItEntry[]> =
    inject(ResourceService).allClockItEntries;
  protected readonly loading: Signal<boolean> = inject(ResourceService).loading;
  protected readonly activeTab = signal<ResourcePageTab>('projects');
  protected readonly resourcePageTabs = RESOURCE_PAGE_TABS;
  protected readonly clockItMonth = signal<number | null>(null);
  protected readonly clockItYear = signal<number | null>(null);

  protected readonly clockItProjectOptions = computed((): FilterOption[] => [
    { value: '', label: 'All projects' },
    ...this.allProjects().map((p) => ({ value: p.id, label: p.name })),
  ]);

  private readonly resourceService = inject(ResourceService);
  private readonly employeeSeniorityFilter = signal('');
  private readonly projectTypeFilter = signal('');
  private readonly clockItProjectId = signal('');

  public ngOnInit(): void {
    void this.resourceService.loadAll();
  }

  protected setActiveTab(tab: ResourcePageTab): void {
    this.activeTab.set(tab);
  }

  protected onSeniorityFilterChange(seniorityLevel: string): void {
    this.employeeSeniorityFilter.set(seniorityLevel);
    void this.resourceService.loadEmployees(seniorityLevel);
  }

  protected onProjectTypeFilterChange(type: string): void {
    this.projectTypeFilter.set(type);
    void this.resourceService.loadProjects(type);
  }

  protected onClockItProjectFilterChange(projectId: string): void {
    this.clockItProjectId.set(projectId);
    void this.resourceService.loadClockItEntries({
      projectId,
      month: this.clockItMonth(),
      year: this.clockItYear(),
    });
  }

  protected onClockItPeriodFilterChange(period: { month: number; year: number } | null): void {
    this.clockItMonth.set(period?.month ?? null);
    this.clockItYear.set(period?.year ?? null);
    void this.resourceService.loadClockItEntries({
      projectId: this.clockItProjectId(),
      month: period?.month ?? null,
      year: period?.year ?? null,
    });
  }

  protected async updateProjectBonusEligibility(
    projectId: string,
    eligibility: BonusEligibility,
  ): Promise<void> {
    await this.resourceService.updateProjectBonusEligibility(projectId, eligibility);
  }

  protected async syncClockItData(): Promise<void> {
    await this.resourceService.syncClockItData();
  }
}
