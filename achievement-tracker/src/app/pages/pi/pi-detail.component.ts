import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { DropdownMenuComponent } from '@shared/components/dropdown-menu/dropdown-menu.component';
import { CardComponent } from '@shared/components/card/card.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { UploadProjectScoresModalComponent } from '@pages/pi/upload-project-scores-modal/upload-project-scores-modal.component';
import { TableComponent } from '@shared/components/table/table.component';
import { PiDetailStore } from '@store/pi-detail.store';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import type { PiDetailTab } from '@core/types/store.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';
import type { TableColumn, TableRowAction } from '@shared/types/table.types';

type Metric = { id: string; name: string; weight: number };

const TABS: readonly { value: PiDetailTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'projects', label: 'Projects' },
  { value: 'project-scores', label: 'Project Scores' },
];

@Component({
  selector: 'auts-pi-detail',
  imports: [
    CommonModule,
    BreadcrumbComponent,
    ButtonComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    DropdownMenuComponent,
    UploadProjectScoresModalComponent,
    AddModalComponent,
    ConfirmDeleteModalComponent,
  ],
  providers: [PiDetailStore, ProjectsService],
  templateUrl: './pi-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly piService = inject(PiService);
  protected readonly store = inject(PiDetailStore);
  protected readonly tabs = TABS;
  protected readonly showUploadModal = signal(false);
  protected readonly showAddScoresModal = signal(false);
  protected readonly showAddProjectModal = signal(false);
  protected readonly showManageColumns = signal(false);
  protected readonly draftMetricColumns = signal<string[]>([]);
  protected readonly metricScoresMap = signal<Record<string, number | undefined>>({});
  protected readonly piObjectiveScore = signal(100);
  protected readonly selectedProjectIds = signal<Set<string>>(new Set());
  protected readonly selectedProjectId = signal<string | null>(null);
  protected readonly addProjectDropdownOpen = signal(false);

  protected readonly openBonusDropdownId = signal<string | null>(null);
  protected readonly bonusDropdownPos = signal<{ top: number; left: number }>({ top: 0, left: 0 });
  protected readonly bonusOptions = ['Client', 'Internal Approved', 'Internal Unapproved'] as const;
  protected readonly projectOpenMenuId = signal<string | null>(null);

  protected readonly frameworkColumns: readonly TableColumn<Metric>[] = [
    { header: 'Performance Metrics', cell: (m) => m.name },
    { kind: 'boxed', header: 'Weight', cell: (m) => String(m.weight) },
  ];

  protected readonly projectColumns: readonly TableColumn<PiProject>[] = [
    { header: 'Project Name', cell: (p) => p.name },
    { header: 'Project Type', cell: (p) => p.type },
    {
      kind: 'icon-text',
      header: 'Bonus Eligible',
      cell: (p) => p.bonusEligible,
      icon: 'chevron-down',
      onIconClick: (p, event) => {
        event.stopPropagation();
        const btn = event.currentTarget as HTMLElement;
        const rect = btn.getBoundingClientRect();
        this.bonusDropdownPos.set({ top: rect.bottom + 4, left: rect.left });
        this.openBonusDropdownId.set(this.openBonusDropdownId() === p.id ? null : p.id);
      },
    },
  ];

  protected readonly projectRowActions: readonly TableRowAction<PiProject>[] = [
    {
      label: 'Add Project Scores',
      handler: (p) => {
        this.selectedProjectId.set(p.id);
        this.preFillScores(p.id);
        this.showAddScoresModal.set(true);
      },
    },
    {
      label: 'Add PI Objectives scores',
      handler: (p) =>
        void this.router.navigate(
          ['/pi', this.route.snapshot.paramMap.get('id') ?? '', 'objective-scores'],
          { queryParams: { projectId: p.id } },
        ),
    },
    { label: 'Remove Project', handler: (p) => this.store.openDeleteConfirm(p.id) },
  ];

  protected readonly allMetricColumnNames = computed(() => [
    ...this.store.metricColumns(),
    'Target Achievement',
  ]);

  protected readonly isAllMetricColumnsSelected = computed(
    () =>
      this.draftMetricColumns().length > 0 &&
      this.draftMetricColumns().length === this.allMetricColumnNames().length,
  );

  protected readonly selectedMetricCount = computed(() => this.draftMetricColumns().length);

  protected readonly projectScoreColumns = computed<readonly TableColumn<ProjectScore>[]>(() => {
    const visible = this.store.visibleMetricColumns();
    const allColumns = this.allMetricColumnNames();
    const metricNames =
      visible.length > 0 ? allColumns.filter((m) => visible.includes(m)) : allColumns;

    return [
      { header: 'Projects', cell: (row: ProjectScore) => row.projectName, colWidth: 'w-36' },
      ...metricNames.map((m) => ({
        kind: 'score' as const,
        header: m,
        splitHeader: m.includes(' '),
        cell: (row: ProjectScore) => {
          const val = row.scores[m];
          return val === null || val === undefined ? '-' : String(val);
        },
        colWidth: 'w-36',
      })),
    ];
  });

  @HostListener('document:click')
  protected closeDropdowns(): void {
    this.openBonusDropdownId.set(null);
    this.projectOpenMenuId.set(null);
    this.showManageColumns.set(false);
    this.addProjectDropdownOpen.set(false);
  }

  protected selectBonusOption(projectId: string, option: string): void {
    this.store.updateProjectBonusEligible(projectId, option);
    this.openBonusDropdownId.set(null);
  }

  protected onProjectsAdded(): void {
    this.showAddProjectModal.set(false);
    this.selectedProjectIds.set(new Set());
  }

  protected closeAddProjectModal(): void {
    this.showAddProjectModal.set(false);
    this.selectedProjectIds.set(new Set());
    this.addProjectDropdownOpen.set(false);
  }

  protected requestAddScoresModal(): void {
    this.showAddScoresModal.set(true);
  }

  protected closeAddScoresModal(): void {
    this.showAddScoresModal.set(false);
    this.selectedProjectId.set(null);
    this.resetProjectScoresForm();
  }

  private preFillScores(projectId: string): void {
    const scoreRow = this.store.projectScores().find((ps) => ps.id === projectId);
    const metrics = this.store.metricsWithWeights();
    const newScores: Record<string, number> = {};

    if (scoreRow) {
      metrics.forEach((m) => {
        newScores[m.id] = scoreRow.scores[m.name] ?? 0;
      });
      this.metricScoresMap.set(newScores);
      this.piObjectiveScore.set(scoreRow.scores['Target Achievement'] ?? 100);
    } else {
      this.resetProjectScoresForm();
    }
  }

  protected async confirmAddScores(): Promise<void> {
    const projectId = this.selectedProjectId();
    const piId = this.route.snapshot.paramMap.get('id');

    if (projectId && piId) {
      const metrics = this.store.metricsWithWeights();
      const scores = this.metricScoresMap();

      try {
        for (const metric of metrics) {
          const value = scores[metric.id] ?? 0;
          await this.piService.submitProjectMetricScores(piId, projectId, metric.id, value);
        }

        // Also add PI Objective score sequentially
        // Note: The mutation expects businessValue and achievementScore.
        // Clarification needed: mapping businessValue to what? Using 100 as placeholder.
        await this.store.addPiObjectiveScore(projectId, 100, this.piObjectiveScore());

        this.store.load(piId);
      } catch {
        // Error handling is likely in the service
      }
    }
    this.closeAddScoresModal();
  }

  protected parseScore(raw: string): number {
    const value = Number(raw.replace('%', '').trim());
    return Number.isNaN(value) ? 0 : Math.min(100, Math.max(0, value));
  }

  protected onScoreInput(metricId: string, raw: string): void {
    const value = this.parseScore(raw);
    this.metricScoresMap.update((map) => ({ ...map, [metricId]: value }));
  }

  protected onPiObjectiveInput(raw: string): void {
    this.piObjectiveScore.set(this.parseScore(raw));
  }

  protected get selectedProjectCount(): number {
    return this.selectedProjectIds().size;
  }

  protected get selectedProjects(): readonly PiProject[] {
    return this.store
      .allAvailableProjects()
      .filter((project) => this.selectedProjectIds().has(project.id));
  }

  protected get addProjectTriggerLabel(): string {
    const count = this.selectedProjectCount;
    if (count === 0) return 'Select projects';
    return `${count} project${count > 1 ? 's' : ''} selected`;
  }

  protected toggleAddProjectDropdown(event: Event): void {
    event.stopPropagation();
    this.addProjectDropdownOpen.update((open) => !open);
  }

  protected toggleProjectSelection(id: string): void {
    this.selectedProjectIds.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected removeSelectedProject(id: string): void {
    this.selectedProjectIds.update((set) => {
      const next = new Set(set);
      next.delete(id);
      return next;
    });
  }

  protected async confirmAddProjects(): Promise<void> {
    const ids = Array.from(this.selectedProjectIds());
    if (ids.length > 0) {
      await this.store.assignProjects(ids);
    }
    this.onProjectsAdded();
  }

  private resetProjectScoresForm(): void {
    this.metricScoresMap.set({});
    this.piObjectiveScore.set(100);
  }

  protected applyColumns(columns: string[]): void {
    this.store.setVisibleColumns(columns);
    this.draftMetricColumns.set([...columns]);
    this.showManageColumns.set(false);
  }

  protected toggleAllMetrics(): void {
    const columns = this.allMetricColumnNames();
    this.draftMetricColumns.set(this.isAllMetricColumnsSelected() ? [] : [...columns]);
  }

  protected toggleMetricColumn(column: string): void {
    this.draftMetricColumns.update((columns) =>
      columns.includes(column) ? columns.filter((name) => name !== column) : [...columns, column],
    );
  }

  protected clearMetricColumns(): void {
    this.draftMetricColumns.set([]);
  }

  public ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    void this.store.load(id).then(() => {
      if (this.store.visibleMetricColumns().length === 0) {
        const columns = this.allMetricColumnNames();
        this.store.setVisibleColumns(columns);
        this.draftMetricColumns.set([...columns]);
      } else {
        this.draftMetricColumns.set([...this.store.visibleMetricColumns()]);
      }
    });
  }

  protected tabClass(tab: PiDetailTab): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }
}
