import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ProjectDetailModalComponent } from '@pages/resources/components/project-detail-modal/project-detail-modal.component';
import { ProjectsToolbarComponent } from '@pages/resources/components/projects-toolbar/projects-toolbar.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableColumn } from '@core/types/table.types';
import { PROJECT_TYPE_FILTER_OPTIONS, PROJECT_TYPE_LABELS } from '@core/data/resource.data';
import { Project } from '@core/types/project.types';
import { formatStartDate } from '@helpers/date.utils';

@Component({
  selector: 'auts-projects-tab',
  imports: [
    PaginationComponent,
    ProjectDetailModalComponent,
    ProjectsToolbarComponent,
    EmptyStateComponent,
    TableComponent,
    SpinnerComponent,
  ],
  templateUrl: './projects-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsTabComponent {
  protected readonly svc = inject(ProjectsService);
  protected readonly auditLogSvc = inject(AuditLogService);
  private readonly _router = inject(Router);
  protected readonly projectTypeFilterOptions = PROJECT_TYPE_FILTER_OPTIONS;

  protected readonly columns = computed((): TableColumn<Project>[] => [
    { kind: 'text', header: 'Project', cell: (p) => p.name },
    {
      kind: 'text',
      header: 'Project Type',
      cell: (p) => (p.type ? (PROJECT_TYPE_LABELS[p.type] ?? p.type) : '—'),
    },
    {
      kind: 'text',
      header: 'Start Date',
      cell: (p) => (p.startDate ? formatStartDate(p.startDate) : '—'),
    },
    {
      kind: 'text',
      header: 'End Date',
      cell: (p) => (p.endDate ? formatStartDate(p.endDate) : '—'),
    },
  ]);

  protected viewProject(project: Project): void {
    if (project.type !== 'Internal') {
      this.svc.openProjectDetail(project);
      return;
    }
    void this._router.navigate(['/resources/projects', project.id]);
  }
}
