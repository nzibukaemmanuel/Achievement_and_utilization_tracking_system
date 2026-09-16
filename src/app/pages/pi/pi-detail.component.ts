import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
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
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { UploadScoresPreviewModalComponent } from '@pages/pi/upload-scores-preview-modal/upload-scores-preview-modal.component';
import { SendSurveyModalComponent } from '@pages/pi/send-survey-modal/send-survey-modal.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { PiDetailStore } from '@store/pi-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import type { PiDetailTab } from '@core/types/store.types';
import type { TabItem } from '@core/types/tab-nav.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';
import type { TableColumn, TableRowAction } from '@core/types/table.types';
import { PI_STATUS_LABELS, TABS } from '@core/data/pi.data';
import { focusNextMatch } from '@helpers/keyboard-nav.utils';
import {
  BONUS_ELIGIBILITY_OPTIONS,
  INTERNAL_BONUS_ELIGIBILITY_OPTIONS,
  PROJECT_TYPE_LABELS,
} from '@core/data/resource.data';
import { PiStatus } from '@core/enums/pi-status.enum';
import { BonusEligibility } from '@core/types/project.types';
import type { HeaderButtonConfig, Metric, PiMenuItemConfig } from '@core/types/pi.types';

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
    EmptyStateComponent,
    HasRoleDirective,
    NumericOnlyDirective,
    TooltipComponent,
    RouterLink,
  ],
  providers: [PiDetailStore, ProjectsService, SonarProjectsService],
  templateUrl: './pi-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiDetailComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _userService = inject(UserService);
  protected readonly store = inject(PiDetailStore);
  protected readonly templateService = inject(FormTemplateService);
  protected readonly tabs = computed<TabItem[]>(() => TABS.map((tab) => ({ ...tab })));
  protected readonly deliveryCoachOnly = DELIVERY_COACH_ONLY;
  protected readonly adminAndDc = ADMIN_AND_DELIVERY_COACH;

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

  protected readonly openBonusProject = computed(() => {
    const id = this.store.openBonusDropdownId();
    return id ? (this.store.projects().find((p) => p.id === id) ?? null) : null;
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

  protected eligibilityOptionsFor(type: string | null): BonusEligibility[] {
    return type === 'Internal' ? INTERNAL_BONUS_ELIGIBILITY_OPTIONS : BONUS_ELIGIBILITY_OPTIONS;
  }

  private readonly _isCompleted = computed(() => this.store.pi()?.status === 'COMPLETED');

  private readonly _isDeliveryCoach = computed(() =>
    hasRole(this._userService.role(), DELIVERY_COACH_ONLY),
  );
  private readonly _canManagePi = computed(() =>
    hasRole(this._userService.role(), ADMIN_AND_DELIVERY_COACH),
  );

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
      : 'All project scores must be filled before computing',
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
      this._canManagePi() && activeTab === 'projects'
        ? this._buildAddProjectButton(isCompleted, completedTooltip)
        : null,
    ].filter((button): button is HeaderButtonConfig => button !== null);
  });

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

  protected readonly frameworkColumns: readonly TableColumn<Metric>[] = [
    { header: 'Performance Metrics', cell: (m) => m.name, colWidth: 'w-1/2' },
    { kind: 'score', header: 'Weight', cell: (m) => String(m.weight), colWidth: 'w-1/2' },
  ];

  protected readonly projectColumns = computed((): readonly TableColumn<PiProject>[] => [
    { header: 'Project Name', cell: (p) => p.name },
    {
      header: 'Project Type',
      cell: (p) => (p.type ? (PROJECT_TYPE_LABELS[p.type] ?? p.type) : '—'),
    },
    this._canManagePi() && !this.isCompletedPi()
      ? {
          kind: 'icon-text',
          header: 'Bonus Eligible',
          cell: (p) => p.bonusEligible,
          icon: 'chevron-down',
          showIcon: (p) => p.type !== 'Internal',
          onIconClick: (p, event) => {
            event.stopPropagation();
            const btn = event.currentTarget as HTMLElement;
            const rect = btn.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const openUp = spaceBelow < 160;
            this.store.openBonusDropdown(p.id, {
              top: openUp ? null : rect.bottom + 4,
              bottom: openUp ? window.innerHeight - rect.top + 4 : null,
              left: rect.left,
            });
          },
        }
      : { header: 'Bonus Eligible', cell: (p) => p.bonusEligible },
  ]);

  protected readonly projectRowActions = computed((): readonly TableRowAction<PiProject>[] => {
    if (!this._canManagePi()) return [];
    const action = this._isCompleted() ? 'View ' : 'Edit ';
    return [
      {
        label: action + 'Project Scores',
        handler: (p) => this.store.openAddScoresModal(p.id),
        show: (p) => this._isDeliveryCoach() && p.bonusEligible === 'Internal Approved',
      },
      {
        label: action + 'PI Objectives scores',
        handler: (p) => this.store.navigateToObjectiveScores(p.id),
        show: (p) => this._isDeliveryCoach() && p.bonusEligible === 'Internal Approved',
      },
      {
        label: 'Compute Score',
        handler: (p) => void this.store.finalizeProject(p.id),
        show: () => !this._isCompleted() && this._isDeliveryCoach(),
      },
      {
        label: 'Remove Project',
        handler: (p) => this.store.openDeleteConfirm(p.id),
        show: () => !this._isCompleted() && this._canManagePi(),
      },
    ];
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const onScroll = (event: Event): void => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-add-project-dropdown]')) return;
      if (target?.closest?.('[data-upload-dropdown]')) return;
      if (target?.closest?.('[data-survey-dropdown]')) return;
      this.store.closeAllDropdowns();
      this.surveyDropdownOpen.set(false);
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
    if (target?.closest?.('[data-bonus-menu]')) return;
    this.store.closeAllDropdowns();
    this.surveyDropdownOpen.set(false);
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

  protected readonly surveyMenuPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  protected readonly manageColumnsPosition = signal<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  protected readonly frameworkFooterCells = computed(
    () => ['', 'Total weight: ' + this.store.totalWeight().toFixed(2)] as const,
  );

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
}
