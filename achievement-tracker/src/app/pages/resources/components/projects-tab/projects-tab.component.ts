import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  TemplateRef,
  computed,
  inject,
  signal,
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
import {
  BONUS_ELIGIBILITY_OPTIONS,
  INTERNAL_BONUS_ELIGIBILITY_OPTIONS,
  PROJECT_TYPE_FILTER_OPTIONS,
  PROJECT_TYPE_LABELS,
} from '@core/data/resource.data';
import { BonusEligibility, Project } from '@core/types/project.types';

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

  protected eligibilityOptionsFor(project: Project): BonusEligibility[] {
    return project.type === 'Internal'
      ? INTERNAL_BONUS_ELIGIBILITY_OPTIONS
      : BONUS_ELIGIBILITY_OPTIONS;
  }

  protected readonly bonusMenuPosition = signal<{
    top: number | null;
    bottom: number | null;
    left: number;
  }>({ top: 0, bottom: null, left: 0 });

  private readonly bonusCell = viewChild.required<TemplateRef<{ $implicit: Project }>>('bonusCell');
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    const onScroll = (): void => {
      if (this.svc.openMenuProjectId() !== null) this.svc.openMenuProjectId.set(null);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    this.destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));
  }

  protected readonly columns = computed((): TableColumn<Project>[] => [
    { kind: 'text', header: 'Project', cell: (p) => p.name },
    {
      kind: 'text',
      header: 'Project Type',
      cell: (p) => (p.type ? (PROJECT_TYPE_LABELS[p.type] ?? p.type) : '—'),
    },
    { kind: 'template', header: 'Bonus Eligible', templateRef: this.bonusCell() },
  ]);

  protected onBonusMenuToggle(projectId: string, event: MouseEvent): void {
    event.stopPropagation();
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 160;
    this.bonusMenuPosition.set({
      top: openUp ? null : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : null,
      left: rect.right - 224,
    });
    this.svc.toggleBonusMenu(projectId);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    this.svc.closeBonusMenu(event);
  }
}
