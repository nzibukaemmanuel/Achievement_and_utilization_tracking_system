import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_AND_DELIVERY_COACH, DELIVERY_COACH_ONLY, hasRole } from '@helpers/permissions';
import { HasRoleDirective } from '@core/directives/has-role.directive';
import { NumericOnlyDirective } from '@core/directives/numeric-only.directive';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { UploadScoresPreviewModalComponent } from '@pages/pi/upload-scores-preview-modal/upload-scores-preview-modal.component';
import { SendSurveyModalComponent } from '@pages/pi/send-survey-modal/send-survey-modal.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { NO_FRAMEWORK_FILTER, PiDetailStore } from '@store/pi-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ArmServicesService } from '@core/services/resources/arm-services.service';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import type { PiDetailTab, ProjectScoresExportFormat } from '@core/types/store.types';
import type { TabItem } from '@core/types/tab-nav.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';
import type { TableColumn, TableRowAction } from '@core/types/table.types';
import {
  ASSIGN_FRAMEWORK_TO_PROJECT_ENABLED,
  NO_ACTIVE_FRAMEWORK_LABEL,
  PI_STATUS_LABELS,
  TABS,
} from '@core/data/pi.data';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { CheckboxDropdownComponent } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { ViewFrameworkModalComponent } from '@pages/configurations/components/view-framework-modal/view-framework-modal.component';
import { focusNextMatch } from '@helpers/keyboard-nav.utils';
import {
  buildStabilityDashboardUrl,
  stabilityDashboardBaseUrl,
  isStabilityMetricName,
} from '@helpers/stability-dashboard.utils';
import { environment } from '@environments/environment';
import { PiStatus } from '@core/enums/pi-status.enum';
import { ProjectType } from '@core/enum/project-type.enum';
import type { HeaderButtonConfig, PiMenuItemConfig } from '@core/types/pi.types';

type PiFrameworkTableRow = { id: string; name: string; projectCount: number };
/** A framework on the PI with its metric count, or null while the count is not known. */
type PiFrameworkOverviewRow = { id: string; name: string; metricCount: number | null };

@Component({
  selector: 'auts-pi-detail',
  host: { '(document:click)': 'closeDropdowns($event)' },
  imports: [
    CommonModule,
    SpinnerComponent,
    BreadcrumbComponent,
    ButtonComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    PaginationComponent,
    TabNavComponent,
    UploadScoresPreviewModalComponent,
    SendSurveyModalComponent,
    ModalComponent,
    AddModalComponent,
    ConfirmDeleteModalComponent,
    ConfirmationModalComponent,
    CheckboxDropdownComponent,
    DropdownFilterComponent,
    SearchBarComponent,
    ViewFrameworkModalComponent,
    EmptyStateComponent,
    HasRoleDirective,
    NumericOnlyDirective,
    TooltipComponent,
    RouterLink,
  ],
  providers: [PiDetailStore, ProjectsService, SonarProjectsService, ArmServicesService],
  templateUrl: './pi-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiDetailComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _userService = inject(UserService);
  private readonly _frameworksService = inject(ScoringFrameworksService);
  protected readonly store = inject(PiDetailStore);
  protected readonly templateService = inject(FormTemplateService);
  protected readonly tabs = computed<TabItem[]>(() => TABS.map((tab) => ({ ...tab })));
  protected readonly deliveryCoachOnly = DELIVERY_COACH_ONLY;

  protected readonly piObjectivesMenuItems: PiMenuItemConfig[] = [
    {
      label: 'Upload PI Objective scores',
      icon: 'upload',
      handler: () => this.store.openUploadScores('pi-objectives'),
    },
    {
      label: 'Download PI Objective template',
      icon: 'download',
      handler: () => this.store.downloadPiObjectivesTemplate(),
    },
  ];

  protected readonly projectScoreMenuItems: PiMenuItemConfig[] = [
    {
      label: 'Upload project scores',
      icon: 'upload',
      handler: () => this.store.openUploadScores('project-scores'),
    },
    {
      label: 'Download project scores template',
      icon: 'download',
      handler: () => this.store.downloadProjectScoresTemplate(),
    },
  ];

  protected readonly surveyMenuItems: PiMenuItemConfig[] = [
    {
      label: 'Send Survey',
      icon: 'upload',
      handler: () => this.showSendSurveyModal.set(true),
    },
    {
      label: 'Compute Survey Score',
      icon: 'calculator',
      handler: () => void this.store.computeAllFeedbackScores(),
    },
  ];

  protected isStabilityMetric(name: string): boolean {
    return isStabilityMetricName(name);
  }

  /** One Grafana link for the selected project: its services if known, else the whole dashboard. */
  protected readonly stabilityLink = computed((): string | null => {
    const dashboards = this.store.stabilityDashboards();
    const period = this.store.pi() ?? undefined;
    if (dashboards.length === 1) return dashboards[0].url;
    const base = dashboards[0]?.url ?? stabilityDashboardBaseUrl(environment);
    return buildStabilityDashboardUrl(
      base,
      dashboards.map((d) => d.name),
      period,
    );
  });

  protected readonly selectedProjectName = computed(() => {
    const id = this.store.selectedProjectId();
    if (!id) return null;
    return this.store.projectScores().find((ps) => ps.id === id)?.projectName ?? null;
  });

  protected readonly selectedReturnUrl = computed(() => {
    const id = this.store.pi()?.id;
    if (!id) return null;
    return `/pi/${id}?tab=${this.store.activeTab()}`;
  });

  protected readonly activeFeedbackTemplateId = computed(
    () => this.templateService.templates().find((t) => t.isActive)?.id ?? null,
  );

  protected readonly displayScoreColumns = computed((): readonly TableColumn<ProjectScore>[] => {
    const cols = this.store.projectScoreColumns();
    if (!this.store.isEditingScores()) return cols;
    return cols.map((col): TableColumn<ProjectScore> => {
      if (col.kind !== 'score') return col;
      const metricName = col.header;
      return {
        ...col,
        onInput: (row: ProjectScore, value: string) =>
          this.store.onScoreEdit(row.id, metricName, value),
        error: (row: ProjectScore) => this.store.scoreEditErrors()[row.id]?.[metricName] ?? null,
      };
    });
  });

  private readonly _isCompleted = computed(() => this.store.pi()?.status === 'COMPLETED');

  private readonly _isDeliveryCoach = computed(() =>
    hasRole(this._userService.role(), DELIVERY_COACH_ONLY),
  );
  private readonly _canManagePi = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH),
  );

  /** Only Admin and Delivery Coach may assign a scoring framework to a project. */
  protected readonly canAssignFramework = computed(
    () => ASSIGN_FRAMEWORK_TO_PROJECT_ENABLED && this._canManagePi(),
  );

  protected readonly frameworkToAssign = signal('');

  /** Admin and Delivery Coach manage a PI's frameworks, until the PI is completed. */
  protected readonly canManagePiFrameworks = computed(
    () => this._canManagePi() && !this.isCompletedPi(),
  );

  /** Frameworks ticked in the Assign dialog, waiting for Assign. */
  protected readonly piFrameworksChosen = signal<Set<string>>(new Set());
  protected readonly piFrameworkMenuId = signal<string | null>(null);
  protected readonly piFrameworkOverviewOpen = signal(false);

  /** Active frameworks that are not on this PI yet. */
  protected readonly piFrameworkOptions = computed(() => {
    const onPi = new Set(this.store.piFrameworks().map((f) => f.id));
    return this._frameworksService
      .frameworks()
      .filter((f) => f.status === 'Active' && !onPi.has(f.id))
      .map((f) => ({ value: f.id, label: f.name }));
  });

  /** Metric count per framework id, read from each framework's own details. */
  private readonly _frameworkMetricCounts = signal<Record<string, number>>({});
  private readonly _frameworkMetricCountRequested = new Set<string>();

  /** Each framework on this PI with how many metrics it scores, for the Overview card. */
  protected readonly piFrameworkOverview = computed((): PiFrameworkOverviewRow[] => {
    const known = this._frameworksService.frameworks();
    const loadedCounts = this._frameworkMetricCounts();
    return this.store.piFrameworks().map((piFramework) => {
      const listed = known.find((f) => f.id === piFramework.id);
      const listedCount = Object.keys(listed?.weights ?? {}).length;
      const loadedCount: number | undefined = loadedCounts[piFramework.id];
      return {
        id: piFramework.id,
        name: piFramework.name,
        metricCount: loadedCount ?? (listedCount || null),
      };
    });
  });

  /** Fetches the metric count of every PI framework that does not have one yet. */
  private _loadMissingFrameworkMetricCounts(): void {
    for (const { id } of this.store.piFrameworks()) {
      if (id in this._frameworkMetricCounts() || this._frameworkMetricCountRequested.has(id)) {
        continue;
      }
      this._frameworkMetricCountRequested.add(id);
      void this._frameworksService
        .getMetrics(id, true)
        .then((metrics) =>
          this._frameworkMetricCounts.update((counts) => ({
            ...counts,
            [id]: metrics.length,
          })),
        )
        .catch(() => undefined)
        .finally(() => this._frameworkMetricCountRequested.delete(id));
    }
  }

  protected openPiFrameworkOverview(): void {
    this.piFrameworkOverviewOpen.set(true);
    this._loadMissingFrameworkMetricCounts();
  }

  protected readonly piFrameworkItems = computed(() =>
    this.piFrameworkOptions().map((o) => ({ id: o.value, name: o.label })),
  );

  protected readonly piFrameworkTriggerLabel = computed(() => {
    const chosen = this.piFrameworkOptions().filter((o) => this.piFrameworksChosen().has(o.value));
    return chosen.length ? chosen.map((o) => o.label).join(', ') : 'Select frameworks';
  });

  private _isFrameworkActive(frameworkId: string): boolean {
    return this._frameworksService
      .frameworks()
      .some((f) => f.id === frameworkId && f.status === 'Active');
  }

  /** The framework being assigned to projects, and the projects ticked for it. */
  protected readonly assigningFramework = computed(() => {
    const id = this.store.assignToProjectsFrameworkId();
    return id ? (this.store.piFrameworks().find((f) => f.id === id) ?? null) : null;
  });

  protected readonly projectsChosen = signal<Set<string>>(new Set());

  /** The PI's projects that do not use the framework yet. */
  protected readonly projectItems = computed(() => {
    const frameworkId = this.assigningFramework()?.id;
    const assigned = this.store.assignedFrameworkIds();
    return this.store
      .projects()
      .filter((p) => frameworkId === undefined || assigned[p.id] !== frameworkId)
      .map((p) => ({ id: p.id, name: p.name }));
  });

  protected readonly projectsTriggerLabel = computed(() => {
    const chosen = this.projectItems().filter((p) => this.projectsChosen().has(p.id));
    return chosen.length ? chosen.map((p) => p.name).join(', ') : 'Select projects';
  });

  protected openAssignToProjects(frameworkId: string): void {
    if (!this.canManagePiFrameworks() || !this._isFrameworkActive(frameworkId)) return;
    this.projectsChosen.set(new Set());
    this.store.openAssignToProjects(frameworkId);
  }

  protected onProjectsApplied(ids: Set<string>): void {
    this.projectsChosen.set(new Set(ids));
  }

  protected async onAssignToProjectsConfirmed(): Promise<void> {
    const framework = this.assigningFramework();
    if (!framework || !this.canManagePiFrameworks() || !this._isFrameworkActive(framework.id)) {
      return;
    }
    const ids = this.projectItems()
      .filter((p) => this.projectsChosen().has(p.id))
      .map((p) => p.id);
    if (ids.length === 0) return;
    if (await this.store.assignFrameworkToProjects(framework.id, framework.name, ids)) {
      this.projectsChosen.set(new Set());
    }
  }

  /** The user confirmed changing a framework that has submitted scores, which deletes them. */
  protected async onForcedAssignmentConfirmed(): Promise<void> {
    if (!this.canAssignFramework() && !this.canManagePiFrameworks()) return;
    if (await this.store.confirmForcedAssignment()) {
      this.frameworkToAssign.set('');
      this.projectsChosen.set(new Set());
    }
  }

  protected onAssignToProjectsCancelled(): void {
    this.store.cancelAssignToProjects();
    this.projectsChosen.set(new Set());
  }

  protected openAssignPiFramework(): void {
    if (!this.canManagePiFrameworks()) return;
    this.piFrameworksChosen.set(new Set());
    this.store.openAssignPiFramework();
  }

  protected onPiFrameworksApplied(ids: Set<string>): void {
    this.piFrameworksChosen.set(new Set(ids));
  }

  /** Assigns every ticked framework that is still an available (active, not yet on the PI) one. */
  protected async onAssignPiFrameworkConfirmed(): Promise<void> {
    if (!this.canManagePiFrameworks()) return;
    const chosen = this.piFrameworkOptions()
      .filter((o) => this.piFrameworksChosen().has(o.value))
      .map((o) => ({ id: o.value, name: o.label }));
    if (chosen.length === 0) return;
    if (await this.store.assignFrameworksToPi(chosen)) this.piFrameworksChosen.set(new Set());
  }

  protected onAssignPiFrameworkCancelled(): void {
    this.store.cancelAssignPiFramework();
    this.piFrameworksChosen.set(new Set());
  }

  /** Frameworks the Projects tab can be narrowed to: every one on the PI, or none assigned yet. */
  protected readonly projectFrameworkFilterOptions = computed(() => [
    { value: '', label: 'All scoring frameworks' },
    ...this.store.piFrameworks().map((f) => ({ value: f.id, label: f.name })),
    { value: NO_FRAMEWORK_FILTER, label: 'No scoring framework' },
  ]);

  /** Frameworks the Project Scores tab can be narrowed to; the first option clears the filter. */
  protected readonly projectScoresFrameworkFilterOptions = computed(() => [
    { value: '', label: 'All scoring frameworks' },
    ...this.store.piFrameworks().map((f) => ({ value: f.id, label: f.name })),
  ]);

  private readonly _projectScoresFrameworkName = computed(
    () =>
      this.store.piFrameworks().find((f) => f.id === this.store.projectScoresFrameworkFilter())
        ?.name ?? null,
  );

  /** The framework's name while the tab is narrowed to one, otherwise the PI it belongs to. */
  protected readonly projectScoresTitle = computed(
    () => this._projectScoresFrameworkName() ?? 'Projects in ' + (this.store.pi()?.code ?? '—'),
  );

  /** No scores at all, and no framework filter that would still need its table to be changed. */
  protected readonly showNoProjectScores = computed(
    () =>
      !this.store.loading() &&
      this.store.projectScores().length === 0 &&
      !this.store.projectScoresFrameworkFilter(),
  );

  protected readonly projectScoresEmptyMessage = computed(() => {
    if (this.store.projectScoresSearch().trim()) return 'No projects match your search.';
    const name = this._projectScoresFrameworkName();
    return name
      ? `No projects in this PI are assigned to ${name}.`
      : 'No project scores are available for this PI.';
  });

  /** A project can be scored with any of the PI's frameworks that is active. */
  protected readonly assignFrameworkOptions = computed(() => {
    const active = new Set(
      this._frameworksService
        .frameworks()
        .filter((f) => f.status === 'Active')
        .map((f) => f.id),
    );
    return this.store
      .piFrameworks()
      .filter((f) => active.has(f.id))
      .map((f) => ({ value: f.id, label: f.name }));
  });

  /** The framework the project in the dialog is scored with now, if it has one. */
  protected readonly currentProjectFramework = computed(() => {
    const projectId = this.store.assignFrameworkProjectId();
    if (!projectId) return null;
    const id = this.store.assignedFrameworkIds()[projectId];
    const name = this.store.assignedFrameworkNames()[projectId];
    return id && name ? { id, name } : null;
  });

  protected readonly frameworkDialogTitle = computed(() =>
    this.currentProjectFramework() ? 'Change Scoring Framework' : 'Assign Scoring Framework',
  );

  /** Something must be chosen, and it must differ from what the project already has. */
  protected readonly canConfirmFramework = computed(() => {
    const chosen = this.frameworkToAssign();
    return !!chosen && chosen !== this.currentProjectFramework()?.id;
  });

  private readonly _piStatus = computed(() => this.store.pi()?.status);

  protected readonly piStatusLabel = computed(() => {
    const status = this._piStatus();
    return status ? (PI_STATUS_LABELS[status] ?? status) : '';
  });

  protected readonly isCompletedPi = computed(() => this._piStatus() === PiStatus.Completed);

  protected readonly addScoresModalTitle = computed(() =>
    this.isCompletedPi() ? 'View project scores' : 'Edit project scores',
  );

  protected readonly isUpcomingPi = computed(() => this._piStatus() === PiStatus.Upcoming);

  protected readonly computeAllTooltipText = computed(() =>
    this.isCompletedPi()
      ? 'Not available for a completed PI'
      : 'At least one project must have all the scores of its scoring framework before computing',
  );

  protected readonly showSendSurveyModal = signal(false);

  protected readonly headerButtons = computed((): HeaderButtonConfig[] => {
    const isEditing = this.store.isEditingScores();
    const isCompleted = this.isCompletedPi();
    const isUpcoming = this.isUpcomingPi();
    const activeTab = this.store.activeTab();
    const completedTooltip = 'Not available for a completed PI';

    const scoresActionButton = this._isDeliveryCoach()
      ? this._buildScoresActionButton(isEditing, isCompleted, completedTooltip)
      : null;
    const projectScoresButton =
      this._isDeliveryCoach() && activeTab === 'project-scores'
        ? this._buildProjectScoresButton(isEditing, isCompleted, completedTooltip)
        : null;
    const scoresButtons = isEditing
      ? [projectScoresButton, scoresActionButton]
      : [scoresActionButton, projectScoresButton];

    return [
      this._canManagePi() && activeTab !== 'overview'
        ? this._buildSurveyActionsButton(isUpcoming, isCompleted, completedTooltip)
        : null,
      ...scoresButtons,
      this._canManagePi() && activeTab === 'project-scores'
        ? this._buildSyncStabilityButton(isCompleted, completedTooltip)
        : null,
      this._canManagePi() && activeTab === 'projects'
        ? this._buildAddProjectButton(isCompleted, completedTooltip)
        : null,
    ].filter((button): button is HeaderButtonConfig => button !== null);
  });

  private _buildSyncStabilityButton(
    isCompleted: boolean,
    completedTooltip: string,
  ): HeaderButtonConfig {
    const syncing = this.store.isSyncingStability();
    const noProjects = this.store.projects().length === 0;
    const idleLabel =
      Object.keys(this.store.unsyncedStability()).length > 0 ? 'Re-sync Services' : 'Sync Services';
    const disabled = isCompleted || syncing || noProjects;
    return {
      label: syncing ? 'Syncing…' : idleLabel,
      icon: 'refresh-cw',
      iconPosition: 'left',
      iconSize: 14,
      variant: 'outline',
      disabled,
      tooltip: isCompleted
        ? completedTooltip
        : 'Add projects to the PI to sync Operational Stability.',
      showTooltip: isCompleted || noProjects,
      click: () => void this.store.syncOperationalStability(),
    };
  }

  private _buildAddProjectButton(
    isCompleted: boolean,
    completedTooltip: string,
  ): HeaderButtonConfig {
    return {
      label: 'Add Project',
      icon: 'plus',
      iconPosition: 'left',
      iconSize: 14,
      variant: 'filled',
      disabled: isCompleted,
      tooltip: completedTooltip,
      showTooltip: isCompleted,
      click: () => void this.store.openAddProjectModal(),
    };
  }

  private _buildSurveyActionsButton(
    isUpcoming: boolean,
    isCompleted: boolean,
    completedTooltip: string,
  ): HeaderButtonConfig {
    const surveyActionsDisabled = isUpcoming || isCompleted;
    return {
      label: 'Survey Actions',
      icon: 'chevron-down',
      iconPosition: 'right',
      iconSize: 14,
      variant: 'outline',
      disabled: surveyActionsDisabled,
      tooltip: isCompleted
        ? completedTooltip
        : 'Surveys cannot be sent or scored while the PI is Upcoming',
      showTooltip: surveyActionsDisabled,
      isSurveyDropdownTrigger: true,
      click: () => {},
    };
  }

  private _buildProjectScoresButton(
    isEditing: boolean,
    isCompleted: boolean,
    completedTooltip: string,
  ): HeaderButtonConfig {
    if (isEditing) {
      return {
        label: 'Cancel',
        variant: 'outline',
        disabled: false,
        tooltip: '',
        showTooltip: false,
        click: () => this.store.cancelEditScores(),
      };
    }
    const hasNoProjectScores = this.store.projectScores().length === 0;
    return {
      label: 'Edit Scores',
      icon: 'pencil',
      iconPosition: 'left',
      iconSize: 14,
      variant: 'filled',
      disabled: isCompleted || hasNoProjectScores,
      tooltip: isCompleted ? completedTooltip : 'No project scores available for this PI.',
      showTooltip: isCompleted || hasNoProjectScores,
      click: () => this.store.enterEditScores(),
    };
  }

  private _buildScoresActionButton(
    isEditing: boolean,
    isCompleted: boolean,
    completedTooltip: string,
  ): HeaderButtonConfig {
    if (isEditing) {
      return {
        label: 'Save Scores',
        variant: 'filled',
        disabled: this.store.isSavingScores() || this.store.hasScoreEditErrors(),
        tooltip: '',
        showTooltip: false,
        click: () => void this.store.saveAllScores(),
      };
    }
    return {
      label: 'Import / Export',
      icon: 'chevron-down',
      iconPosition: 'right',
      iconSize: 14,
      variant: 'outline',
      disabled: isCompleted || this.store.projects().length === 0,
      tooltip: completedTooltip,
      showTooltip: isCompleted,
      isDropdownTrigger: true,
      click: () => {},
    };
  }

  protected readonly piStatusBadgeClass = computed(() => {
    const classes: Record<string, string> = {
      [PiStatus.Ongoing]: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
      [PiStatus.Upcoming]: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
      [PiStatus.Computing]: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
      [PiStatus.Completed]: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
    };
    return (
      classes[this._piStatus() ?? ''] ?? 'bg-brandGray-50 border-brandGray-100 text-brandGray-800'
    );
  });

  protected readonly piFrameworkColumns: readonly TableColumn<PiFrameworkTableRow>[] = [
    { header: 'Scoring framework', cell: (f) => f.name, colWidth: 'w-1/2' },
    { header: 'Projects', cell: (f) => String(f.projectCount), colWidth: 'w-1/4' },
  ];

  protected readonly piFrameworkActions: readonly TableRowAction<PiFrameworkTableRow>[] = [
    {
      label: 'Assign to projects',
      handler: (f) => this.openAssignToProjects(f.id),
      show: () => this.canManagePiFrameworks(),
      // Needs an active framework and at least one project on the PI.
      disabled: (f) => !this._isFrameworkActive(f.id) || this.store.projects().length === 0,
    },
    {
      label: 'View Scoring Metrics',
      handler: (f) => this.store.openViewPiFramework(f.id),
    },
    {
      label: 'Remove',
      handler: (f) => this.store.removeFrameworkFromPi(f.id),
      show: () => this.canManagePiFrameworks(),
      // Not while a project of this PI uses the framework.
      disabled: (f) => f.projectCount > 0,
      danger: true,
    },
  ];

  protected readonly projectColumns = computed((): readonly TableColumn<PiProject>[] => [
    { header: 'Project Name', cell: (p) => p.name },
    {
      // The framework assigned to this project during this visit; empty until one is chosen.
      // Switch to the project's backend field once the API returns one — see
      // ASSIGN_FRAMEWORK_TO_PROJECT_ENABLED.
      header: 'Scoring Framework',
      cell: (p) => this.store.assignedFrameworkNames()[p.id] ?? NO_ACTIVE_FRAMEWORK_LABEL,
    },
  ]);

  protected readonly projectRowActions = computed((): readonly TableRowAction<PiProject>[] => {
    if (!this._canManagePi()) return [];
    const action = this._isCompleted() ? 'View ' : 'Edit ';
    return [
      {
        label: action + 'Project Scores',
        handler: (p) => this.store.openAddScoresModal(p.id),
        show: (p) => this._isDeliveryCoach() && p.type === ProjectType.Internal,
      },
      {
        label: action + 'PI Objectives scores',
        handler: (p) => this.store.navigateToObjectiveScores(p.id),
        show: (p) => this._isDeliveryCoach() && p.type === ProjectType.Internal,
      },
      {
        label: 'Compute Score',
        handler: (p) => void this.store.finalizeProject(p.id),
        show: () => !this._isCompleted() && this._isDeliveryCoach(),
      },
      {
        label: 'Assign Scoring Framework',
        handler: (p) => this._openAssignFramework(p.id),
        show: (p) =>
          this.canAssignFramework() &&
          !this._isCompleted() &&
          !this.store.assignedFrameworkIds()[p.id],
      },
      {
        label: 'Replace Scoring Framework',
        handler: (p) => this._openAssignFramework(p.id),
        show: (p) =>
          this.canAssignFramework() &&
          !this._isCompleted() &&
          !!this.store.assignedFrameworkIds()[p.id],
      },
      {
        label: 'View Scoring Metrics',
        handler: (p) => this._viewProjectMetrics(p.id),
        // Needs a framework assigned to the project first.
        disabled: (p) => !this.store.assignedFrameworkIds()[p.id],
      },
      {
        label: 'Remove Project',
        handler: (p) => this.store.openDeleteConfirm(p.id),
        show: () => !this._isCompleted() && this._canManagePi(),
      },
    ];
  });

  /** Opens the metrics of the framework this project is scored with. */
  private _viewProjectMetrics(projectId: string): void {
    const frameworkId = this.store.assignedFrameworkIds()[projectId];
    if (frameworkId) this.store.openViewPiFramework(frameworkId);
  }

  private _openAssignFramework(projectId: string): void {
    this.store.openAssignFramework(projectId);
    // Start on the framework the project already has, so the dialog shows what it is scored with.
    const current = this.currentProjectFramework();
    const stillOffered =
      current && this.assignFrameworkOptions().some((o) => o.value === current.id);
    this.frameworkToAssign.set(stillOffered ? current.id : '');
  }

  protected async onAssignFrameworkConfirmed(): Promise<void> {
    if (!this.canAssignFramework() || !this.canConfirmFramework()) return;
    // Only a framework offered in the dialog (one of the PI's active frameworks) can be assigned.
    const option = this.assignFrameworkOptions().find((o) => o.value === this.frameworkToAssign());
    if (!option) return;
    const assigned = await this.store.confirmAssignFramework(option.value, option.label);
    if (assigned) this.frameworkToAssign.set('');
  }

  protected onAssignFrameworkCancelled(): void {
    this.store.cancelAssignFramework();
    this.frameworkToAssign.set('');
  }

  constructor() {
    effect(() => this._loadMissingFrameworkMetricCounts());
    const destroyRef = inject(DestroyRef);
    const onScroll = (event: Event): void => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-add-project-dropdown]')) return;
      if (target?.closest?.('[data-upload-dropdown]')) return;
      if (target?.closest?.('[data-survey-dropdown]')) return;
      if (target?.closest?.('[data-export-dropdown]')) return;
      this.store.closeAllDropdowns();
      this.surveyDropdownOpen.set(false);
      this.exportDropdownOpen.set(false);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));
  }

  protected onScoreEnter(event: Event): void {
    event.preventDefault();
    const target = event.target as HTMLElement;
    const container = target.closest('dialog') ?? document.body;
    focusNextMatch(container, target, 'input[data-score-input]');
  }

  protected closeDropdowns(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-manage-columns]')) return;
    if (target?.closest?.('[data-add-project-dropdown]')) return;
    if (target?.closest?.('[data-upload-dropdown]')) return;
    if (target?.closest?.('[data-survey-dropdown]')) return;
    if (target?.closest?.('[data-export-dropdown]')) return;
    this.store.closeAllDropdowns();
    this.surveyDropdownOpen.set(false);
    this.exportDropdownOpen.set(false);
  }

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('id') ?? '';
    void this.store.load(id);
    this.templateService.load();
    const params = this._route.snapshot.queryParamMap;
    const openUpload = params.get('openUpload') as 'project-scores' | 'pi-objectives' | null;
    if (openUpload) this.store.openUploadScores(openUpload);
    const tab = params.get('tab') as 'overview' | 'projects' | 'project-scores' | null;
    if (tab) this.store.setTab(tab);
  }

  protected onTabSelect(tab: string): void {
    this.store.setTab(tab as PiDetailTab);
  }

  protected toggleAddProjectDropdown(event: Event): void {
    event.stopPropagation();
    this.store.toggleAddProjectDropdown();
  }

  protected toggleManageColumns(event: Event): void {
    event.stopPropagation();
    if (!this.store.showManageColumns()) {
      const btn = event.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      this.manageColumnsPosition.set({ top: rect.bottom + 4, left: rect.right - 256 });
    }
    this.store.toggleManageColumns();
  }

  protected readonly uploadMenuPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  protected readonly surveyDropdownOpen = signal(false);
  protected readonly exportDropdownOpen = signal(false);
  protected readonly exportMenuPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  protected readonly exportFormats: readonly {
    label: string;
    format: ProjectScoresExportFormat;
  }[] = [
    { label: 'Excel (.xlsx)', format: 'excel' },
    { label: 'PDF (.pdf)', format: 'pdf' },
  ];

  protected readonly surveyMenuPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  protected readonly manageColumnsPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  protected toggleUploadDropdown(event: Event): void {
    event.stopPropagation();
    if (!this.store.uploadDropdownOpen()) {
      const btn = event.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      const isOnlyButton = this.headerButtons().length === 1;
      this.uploadMenuPosition.set({
        top: rect.bottom + 4,
        left: isOnlyButton ? rect.right - 288 : rect.left,
      });
    }
    this.store.toggleUploadDropdown();
  }

  protected toggleSurveyDropdown(event: Event): void {
    event.stopPropagation();
    if (!this.surveyDropdownOpen()) {
      const btn = event.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      this.surveyMenuPosition.set({
        top: rect.bottom + 4,
        left: rect.left,
      });
    }
    this.surveyDropdownOpen.update((open) => !open);
  }

  protected toggleExportDropdown(event: Event): void {
    // Enter would otherwise also fire the button's click and toggle the menu twice.
    if (event instanceof KeyboardEvent) event.preventDefault();
    event.stopPropagation();
    if (!this.exportDropdownOpen()) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      this.exportMenuPosition.set({ top: rect.bottom + 4, left: rect.right - 192 });
    }
    this.exportDropdownOpen.update((open) => !open);
  }

  protected exportProjectScores(format: ProjectScoresExportFormat): void {
    this.exportDropdownOpen.set(false);
    void this.store.exportProjectScores(format);
  }
}
