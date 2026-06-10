import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { SONAR_LINKED_FILTER_OPTIONS } from '@core/data/resource.data';
import type { SonarProject } from '@core/types/sonar-project.types';
import type { TableColumn, TableRowAction } from '@core/types/table.types';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';

@Component({
  selector: 'auts-sonar-projects-tab',
  imports: [EmptyStateComponent, TableComponent, DropdownFilterComponent, SearchBarComponent],
  templateUrl: './sonar-projects-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SonarProjectsTabComponent {
  protected readonly svc = inject(SonarProjectsService);
  protected readonly linkedFilterOptions = SONAR_LINKED_FILTER_OPTIONS;
  protected readonly openMenuId = signal<string | null>(null);

  protected readonly columns = computed((): TableColumn<SonarProject>[] => [
    { header: 'Sonar Project', cell: (sp) => sp.name, colWidth: 'w-2/5' },
    { header: 'Visibility', cell: (sp) => sp.visibility, colWidth: 'w-1/5' },
    { header: 'Project', cell: (sp) => sp.linkedProjectName ?? '-', colWidth: 'w-[30%]' },
  ]);

  protected readonly rowActions: readonly TableRowAction<SonarProject>[] = [
    {
      label: 'Link project',
      handler: () => {},
      show: (sp) => !sp.linkedProjectId,
    },
    {
      label: 'Unlink project',
      handler: (sp) => void this.svc.unlinkProject(sp.id),
      show: (sp) => !!sp.linkedProjectId,
    },
  ];

  protected onMenuToggle(id: string): void {
    this.openMenuId.set(this.openMenuId() === id ? null : id);
  }

  protected onMenuClose(): void {
    this.openMenuId.set(null);
  }
}
