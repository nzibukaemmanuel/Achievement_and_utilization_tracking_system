import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ProjectDetailModalComponent } from '@pages/resources/components/project-detail-modal/project-detail-modal.component';
import { ProjectsToolbarComponent } from '@pages/resources/components/projects-toolbar/projects-toolbar.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { TableColumn } from '@core/types/table.types';
import { BONUS_ELIGIBILITY_OPTIONS, PROJECT_TYPE_FILTER_OPTIONS } from '@core/data/resource.data';
import { Project } from '@core/types/project.types';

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
  protected readonly svc = inject(ProjectsService);
  protected readonly auditLogSvc = inject(AuditLogService);
  protected readonly bonusEligibilityOptions = BONUS_ELIGIBILITY_OPTIONS;
  protected readonly projectTypeFilterOptions = PROJECT_TYPE_FILTER_OPTIONS;

  private readonly bonusCell = viewChild.required<TemplateRef<{ $implicit: Project }>>('bonusCell');

  protected readonly columns = computed((): TableColumn<Project>[] => [
    { kind: 'text', header: 'Project', cell: (p) => p.name },
    { kind: 'text', header: 'Project Type', cell: (p) => p.type },
    { kind: 'template', header: 'Bonus Eligible', templateRef: this.bonusCell() },
  ]);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    this.svc.closeBonusMenu(event);
  }
}
