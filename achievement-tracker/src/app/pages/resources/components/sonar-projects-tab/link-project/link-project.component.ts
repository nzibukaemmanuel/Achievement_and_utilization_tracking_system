import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { PROJECT_TYPE_FILTER_OPTIONS, PROJECT_TYPE_LABELS } from '@core/data/resource.data';
import { usePagination } from '@helpers/pagination.utils';
import type { TableColumn } from '@core/types/table.types';
import type { Project } from '@core/types/project.types';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';

@Component({
  selector: 'auts-link-project',
  imports: [
    SearchBarComponent,
    EmptyStateComponent,
    DropdownFilterComponent,
    SpinnerComponent,
    TableComponent,
    PaginationComponent,
  ],
  templateUrl: './link-project.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LinkProjectComponent implements OnInit {
  protected readonly svc = inject(SonarProjectsService);
  protected readonly projectsSvc = inject(ProjectsService);
  protected readonly typeFilterOptions = PROJECT_TYPE_FILTER_OPTIONS;
  protected readonly tableTitle = computed(() => {
    const count = this.svc.selectedSonarProjectIds().length;
    return count === 1 ? `Link ${count} Sonar Project` : `Link ${count} Sonar Projects`;
  });

  private readonly radioTpl = viewChild.required<TemplateRef<{ $implicit: Project }>>('radioCol');

  protected readonly filteredProjects = computed(() => {
    const q = this.svc.linkProjectSearch().toLowerCase();
    const type = this.svc.linkProjectTypeFilter();
    return this.projectsSvc.projects().filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (type && p.type !== type) return false;
      return true;
    });
  });

  protected readonly pagination = usePagination(this.filteredProjects);

  protected readonly columns = computed((): TableColumn<Project>[] => [
    {
      kind: 'template',
      header: '',
      templateRef: this.radioTpl(),
      colWidth: 'w-14',
    },
    {
      kind: 'text',
      header: 'Project Name',
      cell: (p) => p.name,
      colWidth: 'w-1/2',
    },
    {
      kind: 'text',
      header: 'Project Type',
      cell: (p) => (p.type ? (PROJECT_TYPE_LABELS[p.type] ?? p.type) : '—'),
      colWidth: 'w-1/2',
    },
  ]);

  public ngOnInit(): void {
    if (this.projectsSvc.projects().length === 0) {
      void this.projectsSvc.load();
    }
  }

  protected onSearch(value: string): void {
    this.svc.linkProjectSearch.set(value);
    this.pagination.reset();
  }

  protected onTypeFilter(value: string): void {
    this.svc.linkProjectTypeFilter.set(value);
    this.pagination.reset();
  }

  protected onRowClick(project: Project): void {
    this.svc.selectedLinkProjectId.set(project.id);
  }
}
