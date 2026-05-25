import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  TemplateRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ProjectDetailModalComponent } from '@resources/components/project-detail-modal/project-detail-modal.component';
import { ProjectsToolbarComponent } from '@resources/components/projects-toolbar/projects-toolbar.component';
import {
  BONUS_ELIGIBILITY_OPTIONS,
  PROJECT_TYPE_FILTER_OPTIONS,
} from '@resources/data/resource-filter-options.data';
import type { BonusEligibility, Project } from '@resources/types/project.types';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn } from '@shared/types/table.types';
import { usePagination } from '@shared/utils/pagination.utils';

@Component({
  selector: 'auts-projects-tab',
  imports: [
    PaginationComponent,
    ProjectDetailModalComponent,
    ProjectsToolbarComponent,
    EmptyStateComponent,
    TableComponent,
  ],
  templateUrl: './projects-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsTabComponent {
  // Public inputs
  public readonly allProjects = input.required<readonly Project[]>();

  // Public outputs
  public readonly bonusEligibilitySet = output<{
    projectId: string;
    eligibility: BonusEligibility;
  }>();
  public readonly typeFilterChange = output<string>();

  // Protected fields
  protected readonly bonusEligibilityOptions = BONUS_ELIGIBILITY_OPTIONS;
  protected readonly projectTypeFilterOptions = PROJECT_TYPE_FILTER_OPTIONS;

  protected readonly searchQuery = signal('');
  protected readonly typeFilter = signal('');
  protected readonly selectedProject = signal<Project | null>(null);
  protected readonly openMenuProjectId = signal<string | null>(null);

  // Backend handles type filtering; only search is done client-side
  protected readonly filteredProjects = computed(() => {
    const searchQuery = this.searchQuery().toLowerCase();
    return this.allProjects().filter(
      (project) => !searchQuery || project.name.toLowerCase().includes(searchQuery),
    );
  });

  protected readonly pagination = usePagination(this.filteredProjects);

  protected readonly columns = computed((): TableColumn<Project>[] => [
    { kind: 'text', header: 'Project', cell: (p) => p.name },
    { kind: 'text', header: 'Project Type', cell: (p) => p.projectType },
    { kind: 'template', header: 'Bonus Eligible', templateRef: this.bonusCell() },
  ]);

  // Private fields
  private readonly bonusCell = viewChild.required<TemplateRef<{ $implicit: Project }>>('bonusCell');

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-bonus-menu]')) {
      this.openMenuProjectId.set(null);
    }
  }

  protected onSearch(searchValue: string): void {
    this.searchQuery.set(searchValue);
    this.pagination.reset();
  }

  protected onTypeFilter(filterValue: string): void {
    this.typeFilter.set(filterValue);
    this.pagination.reset();
    this.typeFilterChange.emit(filterValue);
  }

  protected openProjectDetail(project: Project): void {
    this.selectedProject.set(project);
  }

  protected closeProjectDetail(): void {
    this.selectedProject.set(null);
  }

  protected toggleBonusMenu(projectId: string): void {
    this.openMenuProjectId.update((currentId) => (currentId === projectId ? null : projectId));
  }

  protected selectBonusEligibility(projectId: string, eligibility: BonusEligibility): void {
    this.bonusEligibilitySet.emit({ projectId, eligibility });
    this.openMenuProjectId.set(null);
  }
}
