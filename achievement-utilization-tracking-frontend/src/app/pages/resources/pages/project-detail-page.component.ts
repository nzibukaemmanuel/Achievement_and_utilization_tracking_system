import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SelectStakeholdersModalComponent } from '@pages/resources/components/select-stakeholders-modal/select-stakeholders-modal.component';
import { FrameworkAssignmentHistoryModalComponent } from '@pages/resources/components/framework-assignment-history-modal/framework-assignment-history-modal.component';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { UserService } from '@core/services/user/user.service';
import { ProjectDetailStore } from '@store/project-detail.store';
import { ProjectType } from '@core/enum/project-type.enum';
import type {
  ProjectDetailRow,
  ProjectFrameworkHistoryRow,
  Stakeholder,
} from '@core/types/project.types';
import type { TableColumn, TableStatusConfig } from '@core/types/table.types';
import type { IconName } from '@shared/ui-kit/icon/icon.component';
import {
  PROJECT_DETAIL_TABS,
  PROJECT_STATUS_BADGE_CLASSES,
  PROJECT_TYPE_LABELS,
} from '@core/data/resource.data';
import { PI_STATUS_TABLE_CONFIG } from '@core/data/pi.data';
import { toInitials } from '@helpers/string.utils';
import { formatStartDate } from '@helpers/date.utils';
import { ADMIN_AND_DELIVERY_COACH, hasRole } from '@helpers/permissions';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';

/** A cell of the Program Increment table; empty for the other tab's rows. */
function historyCell(
  row: ProjectDetailRow,
  read: (row: ProjectFrameworkHistoryRow) => string,
): string {
  return 'framework' in row ? read(row) : '';
}

@Component({
  selector: 'auts-project-detail-page',
  imports: [
    BreadcrumbComponent,
    EmptyStateComponent,
    ButtonComponent,
    CardComponent,
    IconComponent,
    SpinnerComponent,
    TableComponent,
    PaginationComponent,
    SelectStakeholdersModalComponent,
    FrameworkAssignmentHistoryModalComponent,
  ],
  providers: [ProjectDetailStore, ProjectsService, EmployeesService, StakeholdersService],
  templateUrl: './project-detail-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDetailPageComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _userSvc = inject(UserService);
  protected readonly store = inject(ProjectDetailStore);
  protected readonly tabs = PROJECT_DETAIL_TABS;

  protected readonly canManageStakeholders = computed(
    () =>
      hasRole(this._userSvc.role(), ADMIN_AND_DELIVERY_COACH) &&
      this.store.project()?.type === ProjectType.Internal,
  );

  protected readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => [
    { label: 'Resources', routerLink: '/resources/projects' },
    { label: this.store.project()?.name ?? '' },
  ]);

  protected readonly statusBadgeClass = computed(
    () => PROJECT_STATUS_BADGE_CLASSES[this.store.project()?.status ?? ''] ?? '',
  );

  protected readonly projectTypeLabel = computed(() => {
    const type = this.store.project()?.type;
    return type ? (PROJECT_TYPE_LABELS[type] ?? type) : '—';
  });

  protected readonly durationLabel = computed(() => {
    const startDate = this.store.project()?.startDate;
    const endDate = this.store.project()?.endDate;
    const start = startDate ? formatStartDate(startDate) : '—';
    const end = endDate ? formatStartDate(endDate) : '—';
    return `${start} - ${end}`;
  });

  protected readonly stakeholdersSubtitle = computed(() => {
    const count = this.store.stakeholders().length;
    return `${count} Stakeholder${count === 1 ? '' : 's'}`;
  });

  protected readonly projectStats = computed(
    (): { icon: IconName; label: string; value: string }[] => [
      { icon: 'folder', label: 'Project Type', value: this.projectTypeLabel() },
      { icon: 'user', label: 'Client Name', value: this.store.project()?.clientName ?? '—' },
      { icon: 'calendar', label: 'Duration', value: this.durationLabel() },
      {
        icon: 'users',
        label: 'Employees Onboard',
        value: String(this.store.employeesOnboardCount()),
      },
    ],
  );

  protected readonly toInitials = toInitials;
  private readonly _endDateCell =
    viewChild.required<TemplateRef<{ $implicit: ProjectFrameworkHistoryRow }>>('endDateCell');
  private readonly _stakeholderNameCell =
    viewChild.required<TemplateRef<{ $implicit: Stakeholder }>>('stakeholderNameCell');

  protected readonly activeTableTitle = computed(() =>
    this.store.activeTab() === 'programIncrement'
      ? "Program Increment's Framework Assignment History"
      : 'Stakeholders',
  );

  protected readonly activeTableEmptyMessage = computed(() =>
    this.store.activeTab() === 'programIncrement'
      ? 'No Program Increments are attached to this project.'
      : 'No Stakeholders are attached to this project.',
  );

  protected readonly activeTableEmptyTitle = computed(() =>
    this.store.activeTab() === 'programIncrement' ? 'No Program Increments' : 'No Stakeholders',
  );

  protected readonly activeTableStatusConfig = computed<TableStatusConfig<ProjectDetailRow> | null>(
    () =>
      this.store.activeTab() === 'programIncrement'
        ? (PI_STATUS_TABLE_CONFIG as TableStatusConfig<ProjectDetailRow>)
        : null,
  );

  protected readonly activeTableColumns = computed<readonly TableColumn<ProjectDetailRow>[]>(() =>
    this.store.activeTab() === 'programIncrement'
      ? [
          { kind: 'text', header: 'PI Name', cell: (row) => historyCell(row, (r) => r.code) },
          {
            kind: 'text',
            header: 'Scoring Framework',
            cell: (row) => historyCell(row, (r) => r.framework),
          },
          {
            kind: 'text',
            header: 'Assignment date',
            cell: (row) => historyCell(row, (r) => r.assignmentDate),
          },
          { kind: 'template', header: 'End date', templateRef: this._endDateCell() },
          {
            kind: 'text',
            header: 'Assigned By',
            cell: (row) => historyCell(row, (r) => r.assignedBy),
          },
        ]
      : [
          {
            kind: 'template',
            header: 'Stakeholder Name',
            templateRef: this._stakeholderNameCell(),
          },
          {
            kind: 'text',
            header: 'Email Address',
            cell: (row) => ('email' in row ? row.email : ''),
          },
        ],
  );

  /** Only a row with a framework has a card to open. */
  protected readonly hasFramework = (row: ProjectDetailRow): boolean =>
    'framework' in row && row.frameworkId !== null;

  protected onRowClick(row: ProjectDetailRow): void {
    if ('framework' in row && this.hasFramework(row)) void this.store.openAssignment(row);
  }

  public ngOnInit(): void {
    const projectId = this._route.snapshot.paramMap.get('id') ?? '';
    void this.store.load(projectId);
  }
}
