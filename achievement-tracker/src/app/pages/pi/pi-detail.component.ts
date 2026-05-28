import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { TableComponent } from '@shared/components/table/table.component';
import { DropdownMenuComponent } from '@shared/components/dropdown-menu/dropdown-menu.component';
import { CardComponent } from '@shared/components/card/card.component';
import { UploadProjectScoresModalComponent } from '@pages/pi/upload-project-scores-modal/upload-project-scores-modal.component';
import { AddProjectScoresModalComponent } from '@pages/pi/add-project-scores-modal/add-project-scores-modal.component';
import { AddProjectToPiModalComponent } from '@pages/pi/add-project-to-pi-modal/add-project-to-pi-modal.component';
import { PiDetailStore } from '@store/pi-detail.store';
import type { PiDetailTab } from '@core/types/store.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';
import type { TableColumn, TableRowAction } from '@shared/types/table.types';

type Metric = { id: string; name: string; weight: number };
type ProjectScoreMetric = { id: string; name: string };

const PROJECT_SCORE_METRICS: readonly ProjectScoreMetric[] = [
  { id: 'pi-objectives', name: 'PI Objectives' },
  { id: 'operational-stability', name: 'Operational Stability' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction' },
  { id: 'sonarqube', name: 'SonarQube' },
  { id: 'security-rating', name: 'Security Rating' },
  { id: 'ai-usage', name: 'AI Usage' },
  { id: 'target-achievement', name: 'Target Achievement' },
];

const TABS: readonly { value: PiDetailTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'projects', label: 'Projects' },
  { value: 'project-scores', label: 'Project Scores' },
];

@Component({
  selector: 'auts-pi-detail',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    DropdownMenuComponent,
    UploadProjectScoresModalComponent,
    AddProjectScoresModalComponent,
    AddProjectToPiModalComponent,
  ],
  providers: [PiDetailStore],
  templateUrl: './pi-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(PiDetailStore);
  protected readonly tabs = TABS;
  protected readonly showUploadModal = signal(false);
  protected readonly showAddScoresModal = signal(false);
  protected readonly showAddProjectModal = signal(false);
  protected readonly showManageColumns = signal(false);
  protected readonly draftMetricColumns = signal<string[]>([]);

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
    { label: 'Add Project Scores', handler: () => this.showAddScoresModal.set(true) },
    { label: 'Add PI Objectives scores', handler: () => {} },
    { label: 'Remove Project', handler: (p) => this.store.removeProject(p.id) },
  ];

  protected readonly allMetricColumnNames = computed(() =>
    PROJECT_SCORE_METRICS.map((m) => m.name),
  );

  protected readonly isAllMetricColumnsSelected = computed(
    () =>
      this.draftMetricColumns().length > 0 &&
      this.draftMetricColumns().length === this.allMetricColumnNames().length,
  );

  protected readonly selectedMetricCount = computed(() => this.draftMetricColumns().length);

  protected readonly projectScoreColumns = computed<readonly TableColumn<ProjectScore>[]>(() => {
    const visible = this.store.visibleMetricColumns();
    const metricNames =
      visible.length > 0
        ? PROJECT_SCORE_METRICS.filter((m) => visible.includes(m.name))
        : PROJECT_SCORE_METRICS;

    return [
      { header: 'Projects', cell: (row: ProjectScore) => row.projectName, colWidth: 'w-36' },
      ...metricNames.map((m) => ({
        kind: 'score' as const,
        header: m.name,
        splitHeader: m.name.includes(' '),
        cell: (row: ProjectScore) => String(row.scores[m.name] ?? '-'),
        colWidth: 'w-36',
      })),
    ];
  });

  @HostListener('document:click')
  protected closeDropdowns(): void {
    this.openBonusDropdownId.set(null);
    this.projectOpenMenuId.set(null);
    this.showManageColumns.set(false);
  }

  protected selectBonusOption(projectId: string, option: string): void {
    this.store.updateProjectBonusEligible(projectId, option);
    this.openBonusDropdownId.set(null);
  }

  protected onProjectsAdded(): void {
    this.showAddProjectModal.set(false);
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
    this.store.load(id);
    if (this.store.visibleMetricColumns().length === 0) {
      const columns = this.allMetricColumnNames();
      this.store.setVisibleColumns(columns);
      this.draftMetricColumns.set([...columns]);
    } else {
      this.draftMetricColumns.set([...this.store.visibleMetricColumns()]);
    }
  }

  protected tabClass(tab: PiDetailTab): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }
}
