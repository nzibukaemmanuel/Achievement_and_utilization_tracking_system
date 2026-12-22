import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import { formatPercent } from '@helpers/math.utils';
import { parseObjectiveScore } from '@helpers/objective-score.utils';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import {
  FrameworkAssignmentRefusedError,
  FrameworkChangeBlockedError,
  PiService,
} from '@core/services/pi/pi.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ArmServicesService } from '@core/services/resources/arm-services.service';
import { isStabilityMetricName } from '@helpers/stability-dashboard.utils';
import { formatHeldStability, heldStabilityNote } from '@helpers/stability-held.utils';
import { heldChangesFrom, syncInfoFrom, unsyncedFrom } from '@helpers/stability-metrics.utils';
import {
  summarizeProjectStabilitySync,
  summarizeStabilitySync,
  type StabilitySyncSummary,
} from '@helpers/stability-sync.utils';
import type { StabilitySyncResult } from '@core/types/operational-stability.types';
import { ToastService } from '@core/services/toast/toast.service';
import { ExcelService } from '@core/services/excel/excel.service';
import { ProjectScoresExportService } from '@core/services/project-scores-export/project-scores-export.service';
import type {
  PendingForcedAssignment,
  PiDetailStateExtended,
  PiDetailTab,
  StabilityConflict,
  ProjectScoresExportFormat,
  UploadScoresType,
} from '@core/types/store.types';
import type {
  PiFrameworkRef,
  PiTargetAchievementExportData,
  ProjectScoreResult,
} from '@core/types/pi.types';
import type { ProjectScore } from '@core/types/project.types';
import type { TableColumn } from '@core/types/table.types';
import { formatDateShort } from '@helpers/date.utils';
import { buildProjectScoresExportModel } from '@helpers/project-scores-export.utils';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import { ProjectType } from '@core/enum/project-type.enum';

/** The Projects tab filter value for projects that have no scoring framework yet. */
export const NO_FRAMEWORK_FILTER = '__none__';

const NOT_ASSIGNABLE_TO_PI_MESSAGE = 'Only internal projects can be assigned to a PI period.';

function isAssignableToPi(type: string | null): boolean {
  return type === ProjectType.Internal;
}

function validatePiObjectiveRow(row: Record<string, string>): string[] {
  const messages: string[] = [];
  const bv = Number(row['Business Value Rank']);
  const as_ = parseObjectiveScore(row['Objective Score']);
  const bvRaw = row['Business Value Rank'];
  const asRaw = row['Objective Score'];

  if (!bvRaw || Number.isNaN(bv) || bv <= 0) {
    messages.push('businessValueRank: Business value rank must be greater than zero');
  } else if (bv > 10) {
    messages.push('businessValueRank: Business value rank must not exceed 10');
  }

  if (asRaw === undefined || asRaw === '' || Number.isNaN(as_) || as_ < 0) {
    messages.push('achievementScore: Achievement score must be at least 0');
  } else if (as_ > 100) {
    messages.push('achievementScore: Achievement score must not exceed 100');
  }

  return messages;
}

function validateMetricScoreRow(row: Record<string, string>, metricNames: string[]): string[] {
  const messages: string[] = [];
  for (const name of metricNames) {
    const raw = row[name];
    if (raw === undefined || raw === '') continue;
    const value = Number(raw);
    if (Number.isNaN(value)) {
      messages.push(`${name}: Score must be a number`);
    } else if (value < 0) {
      messages.push(`${name}: Score must be at least 0`);
    } else if (value > 100) {
      messages.push(`${name}: Score must not exceed 100`);
    }
  }
  return messages;
}

function buildProjectScoresInputs(
  rows: Record<string, string>[],
  metrics: Array<{ id: string; name: string }>,
  skipIndices = new Set<number>(),
  metricIdsForProject: (projectId: string) => ReadonlySet<string> | null = () => null,
): {
  inputs: Array<{ projectId: string; scores: Array<{ metricId: string; achievedScore: number }> }>;
  inputIndexToPreviewIdx: Map<number, number>;
} {
  const inputs: Array<{
    projectId: string;
    scores: Array<{ metricId: string; achievedScore: number }>;
  }> = [];
  const inputIndexToPreviewIdx = new Map<number, number>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row['Project ID']) continue;
    if (skipIndices.has(i)) continue;
    const allowedIds = metricIdsForProject(row['Project ID']);
    inputIndexToPreviewIdx.set(inputs.length, i);
    inputs.push({
      projectId: row['Project ID'],
      scores: metrics
        .filter((m) => !allowedIds || allowedIds.has(m.id))
        .filter((m) => row[m.name] !== undefined && row[m.name] !== '')
        .map((m) => ({ metricId: m.id, achievedScore: Number(row[m.name]) || 0 })),
    });
  }
  return { inputs, inputIndexToPreviewIdx };
}

function buildPiObjectiveBatchInputs(
  rows: Record<string, string>[],
  piId: string,
  skipIndices = new Set<number>(),
): {
  inputs: Array<{
    projectId: string;
    piPeriodId: string;
    objectives: Array<{
      objective: string;
      businessValueRank: number;
      achievementScore: number;
      businessValue?: string;
      description?: string;
    }>;
  }>;
  rowIndexToPreviewIdx: Map<number, number>;
} {
  const grouped = new Map<
    string,
    Array<{
      objective: string;
      businessValueRank: number;
      achievementScore: number;
      businessValue?: string;
      description?: string;
      previewIdx: number;
    }>
  >();
  for (let i = 0; i < rows.length; i++) {
    if (skipIndices.has(i)) continue;
    const row = rows[i];
    const projectId = row['Project ID'];
    if (!projectId) continue;
    if (!grouped.has(projectId)) grouped.set(projectId, []);
    grouped.get(projectId)!.push({
      objective: row['Title'] ?? '',
      businessValueRank: Number(row['Business Value Rank']),
      achievementScore: parseObjectiveScore(row['Objective Score']),
      businessValue: row['Business Value'] || undefined,
      description: row['Description'] || undefined,
      previewIdx: i,
    });
  }
  const rowIndexToPreviewIdx = new Map<number, number>();
  let flatIdx = 0;
  const inputs = Array.from(grouped.entries()).map(([projectId, objectives]) => ({
    projectId,
    piPeriodId: piId,
    objectives: objectives.map(({ previewIdx, ...rest }) => {
      rowIndexToPreviewIdx.set(flatIdx++, previewIdx);
      return rest;
    }),
  }));
  return { inputs, rowIndexToPreviewIdx };
}

function collectClientErrors(
  rows: Record<string, string>[],
  validate: (row: Record<string, string>) => string[],
): Record<number, string[]> {
  const errors: Record<number, string[]> = {};
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i]['Project ID']) continue;
    const messages = validate(rows[i]);
    if (messages.length > 0) errors[i] = messages;
  }
  return errors;
}

export const PiDetailStore = signalStore(
  withState<PiDetailStateExtended>({
    piId: null,
    detailedPi: null,
    isDetailedLoading: false,
    activeTab: 'overview',
    projects: [],
    projectsPageSize: PAGE_SIZE,
    allAvailableProjects: [],
    projectScores: [],
    metricColumns: [],
    visibleMetricColumns: [],
    pendingDeleteProjectId: null,
    assignFrameworkProjectId: null,
    assignedFrameworkNames: {},
    assignedFrameworkIds: {},
    frameworkMetrics: [],
    frameworkMetricIds: {},
    showAssignPiFramework: false,
    viewingPiFrameworkId: null,
    assignToProjectsFrameworkId: null,
    pendingForcedAssignment: null,
    showUploadModal: false,
    showAddScoresModal: false,
    showAddProjectModal: false,
    addProjectFrameworkId: '',
    showManageColumns: false,
    draftMetricColumns: [],
    metricScoresMap: {},
    metricScoreErrors: {},
    linkedSonarProjects: [],
    stabilityDashboards: [],
    piObjectivesScore: null,
    selectedProjectIds: [],
    selectedProjectId: null,
    projectSearchQuery: '',
    addProjectDropdownOpen: false,
    projectOpenMenuId: null,
    projectCurrentPage: 1,
    projectFrameworkFilter: '',
    projectTableSearch: '',
    projectScoresFrameworkFilter: '',
    projectScoresSearch: '',
    projectScoresCurrentPage: 1,
    projectScoresPageSize: PAGE_SIZE,
    uploadDropdownOpen: false,
    uploadScoresType: null,
    uploadFileName: null,
    uploadPreviewColumns: [],
    uploadPreviewRows: [],
    uploadParseError: null,
    uploadSubmitting: false,
    duplicateFileUploadError: null,
    isExporting: false,
    isSavingScores: false,
    isSyncingStability: false,
    unsyncedStability: {},
    stabilitySync: {},
    heldStability: {},
    stabilityConflict: null,
    isEditingScores: false,
    scoreEdits: {},
    scoreEditErrors: {},
    uploadRowErrors: null,
    uploadSavedCount: null,
    uploadValidRowCount: null,
  }),
  withComputed((store) => {
    const pi = computed(() => store.detailedPi());

    const piPeriod = computed(() => {
      const p = pi();
      if (!p) return '—';
      const start = formatDateShort(p.startDate);
      if (!p.endDate) return start;
      return `${start} – ${formatDateShort(p.endDate)}`;
    });

    const metricsWithWeights = computed(() => store.frameworkMetrics());

    const totalWeight = computed(() => metricsWithWeights().reduce((sum, m) => sum + m.weight, 0));

    const allMetricColumnNames = computed(() => [...store.metricColumns(), 'Target Achievement']);

    const isAllMetricColumnsSelected = computed(
      () =>
        store.draftMetricColumns().length > 0 &&
        store.draftMetricColumns().length === allMetricColumnNames().length,
    );

    /** True when the project's framework is known and does not score the named metric. */
    const isMetricOutsideFramework = (projectId: string, metricName: string): boolean => {
      const metric = store.frameworkMetrics().find((fm) => fm.name === metricName);
      const frameworkId = store.assignedFrameworkIds()[projectId];
      const ids = frameworkId ? store.frameworkMetricIds()[frameworkId] : undefined;
      return !!metric && !!ids && !ids.includes(metric.id);
    };

    const projectScoreColumns = computed<readonly TableColumn<ProjectScore>[]>(() => {
      const unsynced = store.unsyncedStability();
      const held = store.heldStability();
      const unsyncedClass = (row: ProjectScore): string =>
        unsynced[row.id] ? 'bg-brandError-50 text-brandError-700' : '';
      // A value held for review reads as a warning, not an error: the saved value is still in force.
      const stabilityCellClass = (row: ProjectScore): string =>
        held[row.id] ? 'bg-brandWarning-50 text-brandWarning-700' : unsyncedClass(row);
      const visible = store.visibleMetricColumns();
      const allColumns = allMetricColumnNames();
      const metricNames =
        visible.length > 0 ? allColumns.filter((m) => visible.includes(m)) : allColumns;
      const isEditing = store.isEditingScores();

      return [
        {
          header: 'Projects',
          cell: (row: ProjectScore) => row.projectName,
          colWidth: 'w-36',
          cellClass: unsyncedClass,
        },
        ...metricNames.map((m): TableColumn<ProjectScore> => {
          const isStability = isStabilityMetricName(m);
          const stabilityClass = isStability ? stabilityCellClass : undefined;
          const val = (row: ProjectScore): string => {
            const v = row.scores?.[m];
            return v === null || v === undefined ? '' : String(v);
          };
          if (isEditing && m !== 'Target Achievement' && m !== 'PI Objectives') {
            return {
              kind: 'score' as const,
              header: m,
              splitHeader: m.includes(' '),
              cell: val,
              colWidth: 'w-36',
              cellClass: stabilityClass,
            };
          }
          return {
            header: m,
            splitHeader: m.includes(' '),
            cell: (row: ProjectScore) => {
              if (isStability && held[row.id]) return formatHeldStability(held[row.id]);
              const v = row.scores?.[m];
              if (v === null || v === undefined) {
                return isMetricOutsideFramework(row.id, m) ? 'N/A' : formatPercent(v);
              }
              return formatPercent(v);
            },
            colWidth: 'w-36',
            cellClass: stabilityClass,
          };
        }),
      ];
    });

    /** The PI's projects, narrowed by the search box and the framework picked above the table. */
    const filteredProjects = computed(() => {
      const filter = store.projectFrameworkFilter();
      const query = store.projectTableSearch().trim().toLowerCase();
      const assigned = store.assignedFrameworkIds();
      return store.projects().filter((p) => {
        if (query && !p.name.toLowerCase().includes(query)) return false;
        if (!filter) return true;
        return filter === NO_FRAMEWORK_FILTER ? !assigned[p.id] : assigned[p.id] === filter;
      });
    });

    const projectTotalPages = computed(() =>
      Math.max(1, Math.ceil(filteredProjects().length / store.projectsPageSize())),
    );

    /**
     * Projects ready to compute: they have a scoring framework and a score for every metric of that
     * framework. Metrics the framework does not use are ignored, so projects on different frameworks
     * are judged separately.
     */
    const readyProjectIds = computed((): string[] => {
      const assigned = store.assignedFrameworkIds();
      const idsByFramework = store.frameworkMetricIds();
      const nameById = new Map(store.frameworkMetrics().map((m) => [m.id, m.name]));
      return store
        .projectScores()
        .filter((row) => {
          const frameworkId = assigned[row.id];
          const metricIds = frameworkId ? idsByFramework[frameworkId] : undefined;
          if (!metricIds || metricIds.length === 0) return false;
          return metricIds.every((id) => {
            const name = nameById.get(id);
            return name !== undefined && row.scores?.[name] != null;
          });
        })
        .map((row) => row.id);
    });

    /** The scores narrowed by the search box above the Project Scores table. */
    const filteredProjectScores = computed(() => {
      const query = store.projectScoresSearch().trim().toLowerCase();
      if (!query) return store.projectScores();
      return store.projectScores().filter((ps) => ps.projectName.toLowerCase().includes(query));
    });

    const projectScoresTotalPages = computed(() =>
      Math.max(1, Math.ceil(filteredProjectScores().length / store.projectScoresPageSize())),
    );

    /** Frameworks in this PI's pool, as the backend reports them. */
    const piFrameworks = computed(() =>
      (pi()?.scoringFrameworks ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        projectCount: f.projectCount,
      })),
    );

    return {
      pi,
      piPeriod,
      loading: computed(() => store.isDetailedLoading()),
      metricsWithWeights,
      piFrameworks,
      totalWeight,
      allMetricColumnNames,
      isAllMetricColumnsSelected,
      selectedMetricCount: computed(() => store.draftMetricColumns().length),
      selectedProjectCount: computed(() => store.selectedProjectIds().length),
      assignedProjectIds: computed(() => new Set(store.projects().map((p) => p.id))),
      filteredAvailableProjects: computed(() => {
        const assignable = store.allAvailableProjects().filter((p) => isAssignableToPi(p.type));
        const query = store.projectSearchQuery().trim().toLowerCase();
        if (!query) return assignable;
        return assignable.filter((p) => p.name.toLowerCase().includes(query));
      }),
      newlySelectedProjectCount: computed(() => {
        const assignedIds = new Set(store.projects().map((p) => p.id));
        return store.selectedProjectIds().filter((id) => !assignedIds.has(id)).length;
      }),
      addProjectTriggerLabel: computed(() => {
        const assignedIds = new Set(store.projects().map((p) => p.id));
        const count = store.selectedProjectIds().filter((id) => !assignedIds.has(id)).length;
        if (count === 0) return 'Select projects';
        return `${count} project${count > 1 ? 's' : ''} selected`;
      }),
      selectedProjects: computed(() => {
        const assignedIds = new Set(store.projects().map((p) => p.id));
        return store
          .allAvailableProjects()
          .filter(
            (p) =>
              isAssignableToPi(p.type) &&
              store.selectedProjectIds().includes(p.id) &&
              !assignedIds.has(p.id),
          );
      }),
      projectScoreColumns,
      hasScoreErrors: computed(() =>
        Object.values(store.metricScoreErrors()).some((e) => e !== ''),
      ),
      hasScoreEditErrors: computed(() =>
        Object.values(store.scoreEditErrors()).some((row) => Object.keys(row).length > 0),
      ),
      hasScoreInput: computed(() => Object.values(store.metricScoresMap()).some((v) => v !== '')),
      projectTotalPages,
      filteredProjects,
      paginatedProjects: computed(() => {
        const start = (store.projectCurrentPage() - 1) * store.projectsPageSize();
        return filteredProjects().slice(start, start + store.projectsPageSize());
      }),
      projectPageRangeEnd: computed(() =>
        Math.min(store.projectCurrentPage() * store.projectsPageSize(), filteredProjects().length),
      ),
      projectPageNumbers: computed(() =>
        buildPageNumbers(projectTotalPages(), store.projectCurrentPage()),
      ),
      projectsTotalElements: computed(() => filteredProjects().length),
      filteredProjectScores,
      heldStabilityCount: computed(() => Object.keys(store.heldStability()).length),
      heldStabilityNote: computed(() =>
        heldStabilityNote(Object.keys(store.heldStability()).length),
      ),
      projectScoresTotalElements: computed(() => filteredProjectScores().length),
      projectScoresTotalPages,
      paginatedProjectScores: computed(() => {
        const page = store.projectScoresCurrentPage();
        const size = store.projectScoresPageSize();
        const start = (page - 1) * size;
        return filteredProjectScores().slice(start, start + size);
      }),
      projectScoresPageRangeEnd: computed(() =>
        Math.min(
          store.projectScoresCurrentPage() * store.projectScoresPageSize(),
          filteredProjectScores().length,
        ),
      ),
      projectScoresPageNumbers: computed(() =>
        buildPageNumbers(projectScoresTotalPages(), store.projectScoresCurrentPage()),
      ),
      /**
       * At least one project has a computed Target Achievement, so there is something to report.
       * Projects still missing scores are left without a Target Achievement in the report.
       */
      hasComputedScores: computed(() =>
        store.projectScores().some((s) => s.scores?.['Target Achievement'] != null),
      ),
      readyProjectIds,
      /** True when at least one project can be computed; the others are skipped by Compute All. */
      canComputeAll: computed(() => readyProjectIds().length > 0),
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const frameworksService = inject(ScoringFrameworksService);
    const projectsService = inject(ProjectsService);
    const sonarProjectsService = inject(SonarProjectsService);
    const armServicesService = inject(ArmServicesService);
    const toast = inject(ToastService);
    const router = inject(Router);
    const excelService = inject(ExcelService);
    const exportService = inject(ProjectScoresExportService);
    const uploadPreviewState = inject(UploadPreviewStateService);

    const validateScore = (raw: string): string => {
      const trimmed = raw.replace('%', '').trim();
      if (trimmed === '') return '';
      const numeric = Number(trimmed);
      if (Number.isNaN(numeric)) return 'Score must be a number';
      if (numeric < 0) return 'Score must be at least 0';
      if (numeric > 100) return 'Score must not exceed 100';
      if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return 'Score supports only up to 2 decimal places';
      return '';
    };

    const parseScoreToNumber = (raw: string): number => {
      const value = Number(raw.replace('%', '').trim());
      return Number.isNaN(value) ? 0 : value;
    };

    const resetProjectScoresForm = (): void => {
      patchState(store, {
        metricScoresMap: {},
        metricScoreErrors: {},
        linkedSonarProjects: [],
        stabilityDashboards: [],
        stabilityConflict: null,
        piObjectivesScore: null,
      });
    };

    const showStabilitySummary = (summary: StabilitySyncSummary): void => {
      if (summary.kind === 'success') toast.success(summary.message);
      else if (summary.kind === 'error') toast.error(summary.message);
      else toast.info(summary.message);
    };

    /**
     * The backend never overwrites a score a person entered. When the saved score differs from the
     * synced value, the user is asked whether to keep it or use the synced value.
     */
    const manualScoreKept = (
      projectId: string,
      result: StabilitySyncResult,
    ): StabilityConflict | null => {
      const metric = store.metricsWithWeights().find((m) => isStabilityMetricName(m.name));
      const saved = store.projectScores().find((ps) => ps.id === projectId)?.scores[
        metric?.name ?? ''
      ];
      if (result.syncStatus !== 'SUCCESS' || result.stabilityValue === null) return null;
      if (saved === null || saved === undefined) return null;
      if (Math.abs(saved - result.stabilityValue) < 0.005) return null;
      return {
        projectName: result.project.name,
        metricId: metric!.id,
        saved,
        synced: result.stabilityValue,
      };
    };

    /** Puts the project's freshly synced Operation Stability score into the open score form. */
    const showSyncedStabilityInForm = (projectId: string): void => {
      if (store.selectedProjectId() !== projectId) return;
      const metric = store.metricsWithWeights().find((m) => isStabilityMetricName(m.name));
      const score = store.projectScores().find((ps) => ps.id === projectId)?.scores[
        metric?.name ?? ''
      ];
      if (!metric || score === null || score === undefined || score === 0) return;
      patchState(store, {
        metricScoresMap: { ...store.metricScoresMap(), [metric.id]: String(score) },
        metricScoreErrors: { ...store.metricScoreErrors(), [metric.id]: '' },
      });
    };

    const preFillScores = (projectId: string): void => {
      const scoreRow = store.projectScores().find((ps) => ps.id === projectId);
      const metricScoresMap: Record<string, string> = {};
      if (scoreRow) {
        for (const metric of store.metricsWithWeights()) {
          if (metric.name === 'PI Objectives') continue;
          const score = scoreRow.scores[metric.name];
          if (score !== null && score !== undefined && score !== 0) {
            metricScoresMap[metric.id] = String(score);
          }
        }
      }
      patchState(store, {
        metricScoresMap,
        metricScoreErrors: {},
        linkedSonarProjects: [],
        stabilityDashboards: [],
        stabilityConflict: null,
        piObjectivesScore: scoreRow?.scores['PI Objectives'] ?? null,
      });
    };

    /** Every metric scored by the PI's frameworks, each listed once with its first weight. */
    const loadFrameworkMetrics = async (
      frameworks: readonly { id: string }[],
    ): Promise<{
      metrics: Array<{ id: string; name: string; weight: number }>;
      idsByFramework: Record<string, string[]>;
    }> => {
      const rows = await Promise.all(
        frameworks.map((f) => frameworksService.getMetrics(f.id, true).catch(() => null)),
      );
      const metrics = new Map<string, { id: string; name: string; weight: number }>();
      const idsByFramework: Record<string, string[]> = {};
      rows.forEach((framework, index) => {
        if (!framework) return;
        idsByFramework[frameworks[index].id] = framework.map((m) => m.id);
        for (const m of framework) {
          if (!metrics.has(m.id)) metrics.set(m.id, { id: m.id, name: m.name, weight: m.weight });
        }
      });
      return { metrics: [...metrics.values()], idsByFramework };
    };

    /**
     * The metrics the backend accepts for a project: those of the framework assigned to it.
     * Null when the project's framework is unknown, so nothing is filtered out.
     */
    const metricIdsForProject = (projectId: string): ReadonlySet<string> | null => {
      const frameworkId = store.assignedFrameworkIds()[projectId];
      const ids = frameworkId ? store.frameworkMetricIds()[frameworkId] : undefined;
      return ids ? new Set(ids) : null;
    };

    /**
     * The backend scopes project scores to one framework: fetch the selected framework's, or, with
     * none selected, those of every framework the PI uses.
     */
    const loadProjectScores = (piId: string, frameworks: readonly { id: string }[]) => {
      const selected = store.projectScoresFrameworkFilter();
      const frameworkIds =
        selected && frameworks.some((f) => f.id === selected)
          ? [selected]
          : frameworks.map((f) => f.id);
      return piService.getProjectScoresForFrameworks(piId, frameworkIds);
    };

    const loadData = async (id: string): Promise<void> => {
      patchState(store, { isDetailedLoading: true });
      try {
        const detailedPi = await piService.getById(id);
        patchState(store, { detailedPi });

        const [, scoresData, loadedMetrics] = await Promise.all([
          projectsService.loadByPiPeriod(id),
          loadProjectScores(id, detailedPi.scoringFrameworks ?? []),
          loadFrameworkMetrics(detailedPi.scoringFrameworks ?? []),
        ]);
        patchState(store, {
          frameworkMetrics: loadedMetrics.metrics,
          frameworkMetricIds: loadedMetrics.idsByFramework,
        });

        const mappedScores: ProjectScore[] = scoresData.projectScores.map(
          (res: ProjectScoreResult) => {
            const scores: Record<string, number | null> = {
              'Target Achievement': res.targetAchievement,
            };
            scoresData.metricColumns.forEach((col, index) => {
              const metricScore = res.metricScores[index];
              // A missing metric stays null so it is not mistaken for a real score of 0.
              scores[col] = metricScore?.achievedScore ?? null;
            });
            return {
              id: res.project.id,
              projectName: res.project.name,
              scores,
            };
          },
        );

        // What each project's last sync did is saved by the backend, so it shows after a reload.
        const stabilityMetrics = await piService.getStabilityMetrics(
          id,
          mappedScores.map((row) => row.id),
        );
        const stabilitySync = syncInfoFrom(stabilityMetrics);
        patchState(store, {
          stabilitySync,
          unsyncedStability: unsyncedFrom(stabilitySync),
          heldStability: heldChangesFrom(stabilityMetrics),
        });

        const allColumnNames = [...scoresData.metricColumns, 'Target Achievement'];
        const currentVisible = store.visibleMetricColumns();
        const projectFrameworks = projectsService
          .projects()
          .flatMap((p) => (p.framework ? [{ id: p.id, framework: p.framework }] : []));

        patchState(store, {
          metricColumns: scoresData.metricColumns,
          projectScores: mappedScores,
          projects: projectsService.projects().map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
          })),
          assignedFrameworkNames: Object.fromEntries(
            projectFrameworks.map(({ id, framework }) => [id, framework.name]),
          ),
          assignedFrameworkIds: Object.fromEntries(
            projectFrameworks.map(({ id, framework }) => [id, framework.id]),
          ),
          visibleMetricColumns: currentVisible.length === 0 ? allColumnNames : currentVisible,
          draftMetricColumns: currentVisible.length === 0 ? allColumnNames : [...currentVisible],
        });
        // A reload keeps the user's place; only fall back if that page no longer exists.
        patchState(store, {
          projectCurrentPage: Math.min(store.projectCurrentPage(), store.projectTotalPages()),
          projectScoresCurrentPage: Math.min(
            store.projectScoresCurrentPage(),
            store.projectScoresTotalPages(),
          ),
        });
      } finally {
        patchState(store, { isDetailedLoading: false });
      }
    };

    const loadAvailableProjectsIfNeeded = async (): Promise<void> => {
      if (store.allAvailableProjects().length > 0) return;
      const allProjectsData = await projectsService.getAllProjects();
      patchState(store, {
        allAvailableProjects: allProjectsData.map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type,
        })),
      });
    };

    const submitPiObjectiveBatch = async (
      piId: string,
      rows: Record<string, string>[],
      fileUploadMetadata: { fileName: string } | undefined,
      force: boolean | undefined,
      skipIndices = new Set<number>(),
    ): Promise<void> => {
      const { inputs, rowIndexToPreviewIdx } = buildPiObjectiveBatchInputs(rows, piId, skipIndices);
      const { saved, rowErrors } = await piService.submitBatchProjectPiObjectiveScores(
        inputs,
        fileUploadMetadata,
        force,
      );
      if (rowErrors.length === 0) {
        toast.success('PI objective scores submitted successfully.');
        await loadData(piId);
        patchState(store, {
          uploadScoresType: null,
          uploadFileName: null,
          uploadPreviewColumns: [],
          uploadPreviewRows: [],
          uploadParseError: null,
          uploadSubmitting: false,
          duplicateFileUploadError: null,
          uploadRowErrors: null,
          uploadSavedCount: null,
          uploadValidRowCount: null,
        });
        return;
      }
      const errorsByPreviewIdx: Record<number, string[]> = {};
      for (const err of rowErrors) {
        const previewIdx = rowIndexToPreviewIdx.get(err.rowIndex);
        if (previewIdx !== undefined) errorsByPreviewIdx[previewIdx] = err.messages;
      }
      if (saved.length > 0) {
        toast.success(`${saved.length} row(s) saved successfully.`);
        await loadData(piId);
      }
      patchState(store, {
        uploadSubmitting: false,
        duplicateFileUploadError: null,
        uploadRowErrors: errorsByPreviewIdx,
        uploadSavedCount: saved.length,
        uploadValidRowCount: null,
      });
    };

    const resetUploadState = (): void => {
      patchState(store, {
        uploadScoresType: null,
        uploadFileName: null,
        uploadPreviewColumns: [],
        uploadPreviewRows: [],
        uploadParseError: null,
        uploadSubmitting: false,
        duplicateFileUploadError: null,
        uploadRowErrors: null,
        uploadSavedCount: null,
        uploadValidRowCount: null,
      });
    };

    const applyApiRowErrors = async (
      piId: string,
      rowErrors: Array<{ rowIndex: number; messages: string[] }>,
      indexMap: Map<number, number>,
      saved: unknown[],
      existingErrors: Record<number, string[]> = {},
    ): Promise<void> => {
      const errorsByPreviewIdx: Record<number, string[]> = { ...existingErrors };
      for (const err of rowErrors) {
        const previewIdx = indexMap.get(err.rowIndex);
        if (previewIdx !== undefined) errorsByPreviewIdx[previewIdx] = err.messages;
      }
      if (saved.length > 0) {
        toast.success(`${saved.length} row(s) saved successfully.`);
        await loadData(piId);
      }
      patchState(store, {
        uploadSubmitting: false,
        duplicateFileUploadError: null,
        uploadRowErrors: errorsByPreviewIdx,
        uploadSavedCount: saved.length,
        uploadValidRowCount: null,
      });
    };

    const submitProjectScoresBatch = async (
      piId: string,
      rows: Record<string, string>[],
      metrics: Array<{ id: string; name: string }>,
      fileUploadMetadata: { fileName: string } | undefined,
      force: boolean,
      skipIndices = new Set<number>(),
      existingErrors: Record<number, string[]> = {},
    ): Promise<void> => {
      const { inputs, inputIndexToPreviewIdx } = buildProjectScoresInputs(
        rows,
        metrics,
        skipIndices,
        metricIdsForProject,
      );
      const { saved, rowErrors } = await piService.submitBatchProjectMetricScores(
        piId,
        inputs,
        fileUploadMetadata,
        force || undefined,
      );
      if (rowErrors.length === 0) {
        toast.success('Project scores submitted successfully.');
        await loadData(piId);
        resetUploadState();
        return;
      }
      await applyApiRowErrors(piId, rowErrors, inputIndexToPreviewIdx, saved, existingErrors);
    };

    const assignProjectsToPI = async (piId: string, projectIds: string[]): Promise<void> => {
      await piService.assignProjects(piId, projectIds);
      toast.success('Projects assigned to PI successfully.');
      await loadData(piId);
    };

    /**
     * Scores the projects just added to the PI with the framework chosen in the Add project dialog.
     * The projects are already on the PI, so a refusal is reported and they can still be given a
     * framework later from the project's row action.
     */
    const assignFrameworkToNewProjects = async (
      piId: string,
      frameworkId: string,
      projectIds: string[],
    ): Promise<void> => {
      const frameworkName =
        store.piFrameworks().find((f) => f.id === frameworkId)?.name ?? 'The scoring framework';
      try {
        await piService.assignFrameworkToProjects(piId, frameworkId, projectIds);
        toast.success(`${frameworkName} assigned to the new projects.`);
        await loadData(piId);
      } catch (error: unknown) {
        toast.error(
          error instanceof FrameworkAssignmentRefusedError
            ? error.message
            : 'The projects were added, but the scoring framework could not be assigned.',
        );
      }
    };

    const ASSIGN_FAILED_MESSAGE = 'Failed to assign the scoring framework. Please try again.';

    /**
     * Sends the assignment and returns true once it is saved. When the backend refuses because
     * scores were already submitted, the change is kept pending so the user can confirm it
     * (which retries with `force`); any other refusal is shown to the user.
     */
    const submitAssignment = async (
      pending: PendingForcedAssignment,
      force: boolean,
    ): Promise<boolean> => {
      const piId = store.piId();
      if (!piId) return false;
      try {
        await piService.assignFrameworkToProjects(
          piId,
          pending.frameworkId,
          pending.projectIds,
          force,
        );
        return true;
      } catch (error: unknown) {
        if (error instanceof FrameworkChangeBlockedError && !force) {
          const blocked = new Set(
            error.blockedProjectIds.length > 0 ? error.blockedProjectIds : pending.projectIds,
          );
          patchState(store, {
            pendingForcedAssignment: {
              ...pending,
              blockedProjectNames: store
                .projects()
                .filter((p) => blocked.has(p.id))
                .map((p) => p.name),
            },
          });
        } else {
          toast.error(
            error instanceof FrameworkAssignmentRefusedError
              ? error.message
              : ASSIGN_FAILED_MESSAGE,
          );
        }
        return false;
      }
    };

    /** Closes the dialog the assignment came from, tells the user, and reloads the PI. */
    const finishAssignment = async (
      pending: PendingForcedAssignment,
      forced: boolean,
    ): Promise<void> => {
      const piId = store.piId();
      // Read before the reload below overwrites it.
      const previousName =
        pending.source === 'project'
          ? store.assignedFrameworkNames()[pending.projectIds[0]]
          : undefined;
      if (pending.source === 'project') {
        patchState(store, { assignFrameworkProjectId: null, pendingForcedAssignment: null });
      } else {
        patchState(store, { assignToProjectsFrameworkId: null, pendingForcedAssignment: null });
      }
      let target: string;
      if (pending.source === 'project') {
        target =
          store.projects().find((p) => p.id === pending.projectIds[0])?.name ?? 'the project';
      } else {
        target =
          pending.projectIds.length === 1 ? '1 project' : `${pending.projectIds.length} projects`;
      }
      const scoresNote = forced
        ? ' Their submitted scores and computed target achievement were deleted.'
        : '';
      const replacedNote =
        previousName && previousName !== pending.frameworkName
          ? ` ${previousName} is no longer active for this project.`
          : '';
      toast.success(`${pending.frameworkName} assigned to ${target}.${replacedNote}${scoresNote}`);
      if (piId) await loadData(piId);
    };

    return {
      async load(id: string): Promise<void> {
        patchState(store, {
          piId: id,
          projectTableSearch: '',
          projectScoresSearch: '',
          projectCurrentPage: 1,
          projectScoresCurrentPage: 1,
        });
        await loadData(id);
      },

      setTab(tab: PiDetailTab): void {
        patchState(store, {
          activeTab: tab,
          isEditingScores: false,
          scoreEdits: {},
          scoreEditErrors: {},
        });
        void router.navigate([], {
          queryParams: { tab },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      },

      openDeleteConfirm(id: string): void {
        patchState(store, { pendingDeleteProjectId: id });
      },

      cancelDelete(): void {
        patchState(store, { pendingDeleteProjectId: null });
      },

      openAssignPiFramework(): void {
        patchState(store, { showAssignPiFramework: true });
      },

      cancelAssignPiFramework(): void {
        patchState(store, { showAssignPiFramework: false });
      },

      /** Adds several frameworks to this PI's pool at once. Returns true if any were added. */
      async assignFrameworksToPi(frameworks: readonly PiFrameworkRef[]): Promise<boolean> {
        const piId = store.piId();
        if (!piId) return false;
        const onPi = new Set(store.piFrameworks().map((f) => f.id));
        const fresh = frameworks.filter(
          (f, i) => f.id && !onPi.has(f.id) && frameworks.findIndex((o) => o.id === f.id) === i,
        );
        if (fresh.length === 0) {
          toast.error('These scoring frameworks are already assigned to the PI.');
          return false;
        }
        try {
          await piService.addFrameworks(
            piId,
            fresh.map((f) => f.id),
          );
        } catch {
          toast.error('Failed to assign the scoring frameworks to the PI. Please try again.');
          return false;
        }
        patchState(store, { showAssignPiFramework: false });
        toast.success(
          fresh.length === 1
            ? `${fresh[0].name} assigned to the PI.`
            : `${fresh.length} scoring frameworks assigned to the PI.`,
        );
        await loadData(piId);
        return true;
      },

      /** Removes a framework from this PI's pool. The backend refuses while projects use it. */
      async removeFrameworkFromPi(frameworkId: string): Promise<void> {
        const piId = store.piId();
        const row = store.piFrameworks().find((f) => f.id === frameworkId);
        if (!piId || !row) return;
        if (row.projectCount > 0) {
          toast.error('This scoring framework is used by projects, so it cannot be removed.');
          return;
        }
        try {
          await piService.removeFramework(piId, frameworkId);
        } catch {
          toast.error('Failed to remove the scoring framework from the PI. Please try again.');
          return;
        }
        toast.success(`${row.name} removed from the PI.`);
        await loadData(piId);
      },
      openAssignFramework(projectId: string): void {
        patchState(store, { assignFrameworkProjectId: projectId });
      },

      cancelAssignFramework(): void {
        patchState(store, { assignFrameworkProjectId: null });
      },

      /** Scores the project with the framework on the backend. Returns true once it is saved. */
      async confirmAssignFramework(frameworkId: string, frameworkName: string): Promise<boolean> {
        const piId = store.piId();
        const projectId = store.assignFrameworkProjectId();
        if (!piId || !projectId || !frameworkId) return false;

        const pending: PendingForcedAssignment = {
          source: 'project',
          frameworkId,
          frameworkName,
          projectIds: [projectId],
          blockedProjectNames: [],
        };
        if (!(await submitAssignment(pending, false))) return false;
        await finishAssignment(pending, false);
        return true;
      },

      openViewPiFramework(frameworkId: string): void {
        patchState(store, { viewingPiFrameworkId: frameworkId });
      },

      closeViewPiFramework(): void {
        patchState(store, { viewingPiFrameworkId: null });
      },

      openAssignToProjects(frameworkId: string): void {
        patchState(store, { assignToProjectsFrameworkId: frameworkId });
      },

      cancelAssignToProjects(): void {
        patchState(store, { assignToProjectsFrameworkId: null });
      },

      /** Scores several of this PI's projects with one framework, in a single backend call. */
      async assignFrameworkToProjects(
        frameworkId: string,
        frameworkName: string,
        projectIds: readonly string[],
      ): Promise<boolean> {
        const piId = store.piId();
        if (!piId || !frameworkId) return false;
        const inPi = new Set(store.projects().map((p) => p.id));
        const targets = projectIds.filter((id, i) => inPi.has(id) && projectIds.indexOf(id) === i);
        if (targets.length === 0) return false;

        const pending: PendingForcedAssignment = {
          source: 'projects',
          frameworkId,
          frameworkName,
          projectIds: targets,
          blockedProjectNames: [],
        };
        if (!(await submitAssignment(pending, false))) return false;
        await finishAssignment(pending, false);
        return true;
      },

      /**
       * The user confirmed changing the framework although scores were submitted: retries the
       * assignment with `force`, which deletes those scores. Returns true once it is saved.
       */
      async confirmForcedAssignment(): Promise<boolean> {
        const pending = store.pendingForcedAssignment();
        if (!pending) return false;
        if (!(await submitAssignment(pending, true))) {
          patchState(store, { pendingForcedAssignment: null });
          return false;
        }
        await finishAssignment(pending, true);
        return true;
      },

      /** Keeps the project's current framework and its scores. */
      cancelForcedAssignment(): void {
        patchState(store, { pendingForcedAssignment: null });
      },

      async removeProject(): Promise<void> {
        const piId = store.piId();
        const projectId = store.pendingDeleteProjectId();
        if (!piId || !projectId) return;
        await piService.unassignProjects(piId, [projectId]);
        patchState(store, (state) => ({
          assignedFrameworkNames: Object.fromEntries(
            Object.entries(state.assignedFrameworkNames).filter(([id]) => id !== projectId),
          ),
          assignedFrameworkIds: Object.fromEntries(
            Object.entries(state.assignedFrameworkIds).filter(([id]) => id !== projectId),
          ),
          projects: state.projects.filter((p) => p.id !== projectId),
          projectScores: state.projectScores.filter((ps) => ps.id !== projectId),
          pendingDeleteProjectId: null,
        }));
        toast.success('Project removed from PI successfully.');
      },

      async assignProjects(projectIds: string[]): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        await loadAvailableProjectsIfNeeded();
        const typeById = new Map(store.allAvailableProjects().map((p) => [p.id, p.type]));
        const assignableIds = projectIds.filter(
          (id) => !typeById.has(id) || isAssignableToPi(typeById.get(id) ?? null),
        );
        if (assignableIds.length < projectIds.length) {
          toast.error(NOT_ASSIGNABLE_TO_PI_MESSAGE);
        }
        if (assignableIds.length === 0) return;
        await assignProjectsToPI(piId, assignableIds);
      },

      async finalizeProject(projectId: string): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        await piService.computeTargetAchievement(projectId, piId);
        toast.success('Project score computed successfully.');
        await loadData(piId);
      },

      async finalizeAll(): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        const assigned = store.assignedFrameworkIds();
        const ready = new Set(store.readyProjectIds());
        const projects = store.projects();
        const readyProjects = projects.filter((p) => ready.has(p.id));
        const withoutFramework = projects.filter((p) => !assigned[p.id]);
        const incomplete = projects.filter((p) => assigned[p.id] && !ready.has(p.id));

        if (withoutFramework.length === 0 && incomplete.length === 0 && readyProjects.length > 0) {
          await piService.computePiTargetAchievement(piId);
          toast.success('Project scores computed successfully for all projects.');
          await loadData(piId);
          return;
        }

        // The PI-wide mutation refuses to run while any project lacks a framework or scores, so
        // compute the projects that are ready and tell the user which were skipped and why.
        if (readyProjects.length === 0) {
          toast.error(
            withoutFramework.length === projects.length
              ? 'No project in this PI has a scoring framework assigned.'
              : 'No project has all the scores for its scoring framework yet.',
          );
          return;
        }
        const outcomes = await Promise.allSettled(
          readyProjects.map((p) => piService.computeTargetAchievement(p.id, piId)),
        );
        const failed = readyProjects
          .filter((_, i) => outcomes[i].status === 'rejected')
          .map((p) => p.name);
        const computed = readyProjects.length - failed.length;
        const skipped = [
          withoutFramework.length > 0
            ? `Skipped, no scoring framework: ${withoutFramework.map((p) => p.name).join(', ')}.`
            : '',
          incomplete.length > 0
            ? `Skipped, scores missing: ${incomplete.map((p) => p.name).join(', ')}.`
            : '',
        ]
          .filter(Boolean)
          .join(' ');
        if (failed.length > 0) {
          toast.error(
            `${computed} computed, ${failed.length} failed (${failed.join(', ')}). ${skipped}`,
          );
        } else {
          toast.success(
            `Scores computed for ${computed} ${computed === 1 ? 'project' : 'projects'}. ${skipped}`,
          );
        }
        await loadData(piId);
      },

      async computeAllFeedbackScores(): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        await piService.computeProjectFeedbackScores(piId);
        toast.success('Feedback scores computed successfully.');
        await loadData(piId);
      },

      async exportProjectScores(format: ProjectScoresExportFormat): Promise<void> {
        const piId = store.piId();
        if (!piId || !store.hasComputedScores()) return;
        patchState(store, { isExporting: true });
        try {
          let data: PiTargetAchievementExportData;
          try {
            data = await piService.getPiTargetAchievementExportData(piId);
          } catch {
            // The backend says why (for example which projects are not computed yet), and the
            // global error handler already shows it.
            return;
          }
          const search = store.projectScoresSearch().trim();
          const frameworkId = store.projectScoresFrameworkFilter();
          const filterRows: string[][] = [];
          if (frameworkId) {
            const name =
              store.piFrameworks().find((fw) => fw.id === frameworkId)?.name ?? frameworkId;
            filterRows.push(['Framework Filter', name]);
          }
          if (search) filterRows.push(['Search', search]);
          const model = buildProjectScoresExportModel(data, {
            // The table holds the scores of the chosen framework, narrowed by the search.
            projectIds: filterRows.length
              ? new Set(store.filteredProjectScores().map((ps) => ps.id))
              : undefined,
            filterRows,
          });
          if (model.isEmpty) {
            toast.info(
              filterRows.length
                ? 'No project scores match the current search and filters.'
                : 'There are no project scores to export yet.',
            );
            return;
          }
          if (format === 'excel') await exportService.exportAsExcel(model);
          else exportService.exportAsPdf(model);
          toast.success(`Project scores exported as ${format === 'excel' ? 'Excel' : 'PDF'}.`);
        } catch {
          toast.error('The project scores could not be exported. Please try again.');
        } finally {
          patchState(store, { isExporting: false });
        }
      },

      setVisibleColumns(columns: string[]): void {
        patchState(store, { visibleMetricColumns: columns });
      },

      openUploadModal(): void {
        patchState(store, { showUploadModal: true });
      },

      closeUploadModal(): void {
        patchState(store, { showUploadModal: false });
      },

      /**
       * Syncs Operational Stability for every project of the PI, then reloads the project scores so
       * the synced Operation Stability scores show in the table and the score form.
       */
      async syncOperationalStability(): Promise<void> {
        const piId = store.piId();
        if (!piId || store.isSyncingStability()) return;
        patchState(store, { isSyncingStability: true });
        try {
          const results = await piService.syncOperationalStability(piId);
          await loadData(piId);
          showStabilitySummary(summarizeStabilitySync(results));
        } catch {
          // The backend's reason is already shown by the global error handler.
        } finally {
          patchState(store, { isSyncingStability: false });
        }
      },

      /**
       * Syncs Operational Stability for the project open in the score form, then shows the synced
       * score in the form and the table without touching what else the user has typed.
       */
      async syncProjectStability(): Promise<void> {
        const piId = store.piId();
        const projectId = store.selectedProjectId();
        if (!piId || !projectId || store.isSyncingStability()) return;
        patchState(store, { isSyncingStability: true });
        try {
          const result = await piService.syncProjectOperationalStability(projectId, piId);
          await loadData(piId);
          showSyncedStabilityInForm(projectId);
          const conflict = manualScoreKept(projectId, result);
          if (conflict) patchState(store, { stabilityConflict: conflict });
          else showStabilitySummary(summarizeProjectStabilitySync(result));
        } catch {
          // The backend's reason is already shown by the global error handler.
        } finally {
          patchState(store, { isSyncingStability: false });
        }
      },

      /** Puts the synced value in the form, in place of the manually entered score. */
      useSyncedStability(): void {
        const conflict = store.stabilityConflict();
        if (!conflict) return;
        patchState(store, {
          metricScoresMap: {
            ...store.metricScoresMap(),
            [conflict.metricId]: String(conflict.synced),
          },
          metricScoreErrors: { ...store.metricScoreErrors(), [conflict.metricId]: '' },
          stabilityConflict: null,
        });
      },

      /** Keeps the manually entered score. */
      keepManualStability(): void {
        patchState(store, { stabilityConflict: null });
      },

      async openAddScoresModal(projectId: string): Promise<void> {
        patchState(store, { selectedProjectId: projectId, showAddScoresModal: true });
        preFillScores(projectId);
        const piId = store.pi()?.id;
        const [linked, dashboards] = await Promise.all([
          sonarProjectsService.fetchLinkedByProject(projectId),
          piId
            ? armServicesService.fetchDashboardLinks(projectId, piId, store.pi() ?? undefined)
            : Promise.resolve([]),
        ]);
        patchState(store, { linkedSonarProjects: linked });
        if (store.selectedProjectId() === projectId) {
          patchState(store, { stabilityDashboards: [...dashboards] });
        }
      },

      closeAddScoresModal(): void {
        patchState(store, { showAddScoresModal: false, selectedProjectId: null });
        resetProjectScoresForm();
      },

      async openAddProjectModal(): Promise<void> {
        patchState(store, {
          showAddProjectModal: true,
          addProjectFrameworkId: '',
          selectedProjectIds: store.projects().map((p) => p.id),
          projectSearchQuery: '',
        });
        await loadAvailableProjectsIfNeeded();
      },

      closeAddProjectModal(): void {
        patchState(store, {
          showAddProjectModal: false,
          addProjectFrameworkId: '',
          selectedProjectIds: [],
          projectSearchQuery: '',
          addProjectDropdownOpen: false,
        });
      },

      setAddProjectFramework(frameworkId: string): void {
        patchState(store, { addProjectFrameworkId: frameworkId });
      },

      setProjectFrameworkFilter(frameworkId: string): void {
        patchState(store, { projectFrameworkFilter: frameworkId, projectCurrentPage: 1 });
      },

      setProjectTableSearch(query: string): void {
        patchState(store, { projectTableSearch: query, projectCurrentPage: 1 });
      },

      setProjectScoresSearch(query: string): void {
        patchState(store, { projectScoresSearch: query, projectScoresCurrentPage: 1 });
      },

      /** Narrows the Project Scores tab to one framework ('' for all); the scores are re-fetched. */
      async setProjectScoresFrameworkFilter(frameworkId: string): Promise<void> {
        patchState(store, {
          projectScoresFrameworkFilter: frameworkId,
          projectScoresCurrentPage: 1,
          // Another framework has other metric columns, so show all of the new ones.
          visibleMetricColumns: [],
          draftMetricColumns: [],
        });
        const piId = store.piId();
        if (piId) await loadData(piId);
      },

      setProjectSearchQuery(query: string): void {
        patchState(store, { projectSearchQuery: query });
      },

      toggleManageColumns(): void {
        patchState(store, (s) => ({ showManageColumns: !s.showManageColumns }));
      },

      setProjectOpenMenuId(id: string | null): void {
        patchState(store, { projectOpenMenuId: id });
      },

      setProjectPage(page: number): void {
        patchState(store, { projectCurrentPage: page });
      },

      nextProjectPage(): void {
        const total = store.projectTotalPages();
        const next = Math.min(store.projectCurrentPage() + 1, total);
        if (next === store.projectCurrentPage()) return;
        patchState(store, { projectCurrentPage: next });
      },

      prevProjectPage(): void {
        const prev = Math.max(store.projectCurrentPage() - 1, 1);
        if (prev === store.projectCurrentPage()) return;
        patchState(store, { projectCurrentPage: prev });
      },

      setProjectsPageSize(size: number): void {
        patchState(store, { projectsPageSize: size, projectCurrentPage: 1 });
      },

      setProjectScoresPage(page: number): void {
        patchState(store, { projectScoresCurrentPage: page });
      },

      nextProjectScoresPage(): void {
        const total = store.projectScoresTotalPages();
        patchState(store, (s) => ({
          projectScoresCurrentPage: Math.min(s.projectScoresCurrentPage + 1, total),
        }));
      },

      prevProjectScoresPage(): void {
        patchState(store, (s) => ({
          projectScoresCurrentPage: Math.max(s.projectScoresCurrentPage - 1, 1),
        }));
      },

      setProjectScoresPageSize(size: number): void {
        patchState(store, { projectScoresPageSize: size, projectScoresCurrentPage: 1 });
      },

      closeAllDropdowns(): void {
        patchState(store, {
          projectOpenMenuId: null,
          showManageColumns: false,
          addProjectDropdownOpen: false,
          uploadDropdownOpen: false,
        });
      },

      toggleProjectSelection(id: string): void {
        patchState(store, (s) => ({
          selectedProjectIds: s.selectedProjectIds.includes(id)
            ? s.selectedProjectIds.filter((pid) => pid !== id)
            : [...s.selectedProjectIds, id],
        }));
      },

      removeSelectedProject(id: string): void {
        patchState(store, (s) => ({
          selectedProjectIds: s.selectedProjectIds.filter((pid) => pid !== id),
        }));
      },

      async confirmAddProjects(): Promise<void> {
        const assignedIds = new Set(store.projects().map((p) => p.id));
        const newIds = store.selectedProjectIds().filter((id) => !assignedIds.has(id));
        const typeById = new Map(store.allAvailableProjects().map((p) => [p.id, p.type]));
        const assignableIds = newIds.filter(
          (id) => !typeById.has(id) || isAssignableToPi(typeById.get(id) ?? null),
        );
        if (assignableIds.length < newIds.length) {
          toast.error(NOT_ASSIGNABLE_TO_PI_MESSAGE);
        }
        const piId = store.piId();
        const frameworkId = store.addProjectFrameworkId();
        try {
          if (assignableIds.length > 0 && piId) {
            await assignProjectsToPI(piId, assignableIds);
            if (frameworkId) await assignFrameworkToNewProjects(piId, frameworkId, assignableIds);
          }
        } catch {
          toast.error('Failed to assign projects to PI.');
        } finally {
          patchState(store, {
            showAddProjectModal: false,
            addProjectFrameworkId: '',
            selectedProjectIds: [],
          });
        }
      },

      toggleAddProjectDropdown(): void {
        patchState(store, (s) => ({ addProjectDropdownOpen: !s.addProjectDropdownOpen }));
      },

      onScoreInput(metricId: string, raw: string): void {
        const clean = raw.replaceAll('%', '').trim();
        patchState(store, (s) => ({
          metricScoresMap: { ...s.metricScoresMap, [metricId]: clean },
          metricScoreErrors: { ...s.metricScoreErrors, [metricId]: validateScore(clean) },
        }));
      },

      async confirmAddScores(): Promise<void> {
        if (store.hasScoreErrors()) return;
        const projectId = store.selectedProjectId();
        const piId = store.piId();

        if (projectId && piId) {
          const scoresMap = store.metricScoresMap();
          const allowedIds = metricIdsForProject(projectId);
          const scores = store
            .metricsWithWeights()
            .filter(
              (m) =>
                m.name !== 'PI Objectives' &&
                (!allowedIds || allowedIds.has(m.id)) &&
                (scoresMap[m.id] ?? '').trim() !== '',
            )
            .map((m) => ({
              metricId: m.id,
              achievedScore: parseScoreToNumber(scoresMap[m.id] ?? ''),
            }));

          if (scores.length) {
            await piService.submitProjectMetricScores(piId, projectId, scores);
            await loadData(piId);
            toast.success('Project scores saved successfully.');
          }
        }
        patchState(store, { showAddScoresModal: false, selectedProjectId: null });
        resetProjectScoresForm();
      },

      applyColumns(columns: string[]): void {
        patchState(store, {
          visibleMetricColumns: columns,
          draftMetricColumns: [...columns],
          showManageColumns: false,
        });
      },

      toggleAllMetrics(): void {
        const all = [...store.metricColumns(), 'Target Achievement'];
        const isAll =
          store.draftMetricColumns().length > 0 && store.draftMetricColumns().length === all.length;
        patchState(store, { draftMetricColumns: isAll ? [] : all });
      },

      toggleMetricColumn(column: string): void {
        patchState(store, (s) => ({
          draftMetricColumns: s.draftMetricColumns.includes(column)
            ? s.draftMetricColumns.filter((c) => c !== column)
            : [...s.draftMetricColumns, column],
        }));
      },

      clearMetricColumns(): void {
        patchState(store, { draftMetricColumns: [] });
      },

      navigateToObjectiveScores(projectId: string): void {
        const piId = store.piId();
        const projectName = store.projects().find((p) => p.id === projectId)?.name ?? '';
        void router.navigate(['/pi', piId, 'objective-scores'], {
          queryParams: { projectId, projectName, tab: store.activeTab() },
        });
      },

      toggleUploadDropdown(): void {
        patchState(store, (s) => ({ uploadDropdownOpen: !s.uploadDropdownOpen }));
      },

      closeUploadDropdown(): void {
        patchState(store, { uploadDropdownOpen: false });
      },

      onScoreEdit(projectId: string, metricName: string, value: string): void {
        const clean = value.replaceAll('%', '').trim();
        let error: string | null;
        if (clean === '') {
          const existingScore = store.projectScores().find((ps) => ps.id === projectId)?.scores[
            metricName
          ];
          error = existingScore != null && existingScore !== 0 ? 'Score cannot be cleared' : null;
        } else {
          error = validateScore(clean) || null;
        }
        patchState(store, (s) => {
          const projectErrors = { ...s.scoreEditErrors[projectId] };
          if (error) {
            projectErrors[metricName] = error;
          } else {
            delete projectErrors[metricName];
          }
          return {
            scoreEdits: {
              ...s.scoreEdits,
              [projectId]: { ...s.scoreEdits[projectId], [metricName]: clean },
            },
            scoreEditErrors: { ...s.scoreEditErrors, [projectId]: projectErrors },
          };
        });
      },

      enterEditScores(): void {
        patchState(store, { isEditingScores: true, scoreEdits: {}, scoreEditErrors: {} });
      },

      cancelEditScores(): void {
        patchState(store, { isEditingScores: false, scoreEdits: {}, scoreEditErrors: {} });
      },

      async saveAllScores(): Promise<void> {
        const piId = store.piId();
        if (!piId) return;

        const errors = store.scoreEditErrors();
        const hasErrors = Object.values(errors).some((row) => Object.keys(row).length > 0);
        if (hasErrors) {
          toast.error('Please fix the highlighted errors before saving.');
          return;
        }

        const edits = store.scoreEdits();
        const projectsToUpdate = Object.entries(edits).filter(
          ([, metricEdits]) => Object.keys(metricEdits).length > 0,
        );

        if (projectsToUpdate.length === 0) {
          patchState(store, { isEditingScores: false, scoreEdits: {}, scoreEditErrors: {} });
          return;
        }

        const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
        patchState(store, { isSavingScores: true });

        try {
          for (const [projectId, metricEdits] of projectsToUpdate) {
            const allowedIds = metricIdsForProject(projectId);
            const scores = metrics
              .filter((m) => !allowedIds || allowedIds.has(m.id))
              .filter((m) => metricEdits[m.name] !== undefined && metricEdits[m.name] !== '')
              .map((m) => ({
                metricId: m.id,
                achievedScore: parseScoreToNumber(metricEdits[m.name] ?? '0'),
              }));
            if (scores.length > 0) {
              await piService.submitProjectMetricScores(piId, projectId, scores);
            }
          }
          toast.success('Project scores saved successfully.');
          await loadData(piId);
          patchState(store, { isEditingScores: false, scoreEdits: {}, scoreEditErrors: {} });
        } finally {
          patchState(store, { isSavingScores: false });
        }
      },

      downloadProjectScoresTemplate(): void {
        const metrics = store
          .metricsWithWeights()
          .filter((m) => m.name !== 'PI Objectives' && m.name !== 'Stakeholders Satisfaction');
        const headers = ['Project ID', 'Project Name', ...metrics.map((m) => m.name)];
        const internalProjects = store.projects().filter((p) => p.type === ProjectType.Internal);
        const rows = internalProjects.map((p) => [p.id, p.name, ...metrics.map(() => '')]);
        excelService.downloadTemplate('project-scores-template.xlsx', headers, rows);
        patchState(store, { uploadDropdownOpen: false });
      },

      downloadPiObjectivesTemplate(): void {
        const headers = [
          'Project ID',
          'Project Name',
          'Title',
          'Description',
          'Business Value',
          'Business Value Rank',
          'Objective Score',
        ];
        const internalProjects = store.projects().filter((p) => p.type === ProjectType.Internal);
        const rows = internalProjects.map((p) => [p.id, p.name, '', '', '', '', '']);
        excelService.downloadTemplate('pi-objectives-template.xlsx', headers, rows);
        patchState(store, { uploadDropdownOpen: false });
      },

      openUploadScores(type: UploadScoresType): void {
        patchState(store, {
          uploadScoresType: type,
          uploadFileName: null,
          uploadPreviewColumns: [],
          uploadPreviewRows: [],
          uploadParseError: null,
          uploadDropdownOpen: false,
          duplicateFileUploadError: null,
          uploadRowErrors: null,
          uploadSavedCount: null,
          uploadValidRowCount: null,
        });
      },

      closeUploadScores(): void {
        patchState(store, {
          uploadScoresType: null,
          uploadFileName: null,
          uploadPreviewColumns: [],
          uploadPreviewRows: [],
          uploadParseError: null,
          uploadSubmitting: false,
          duplicateFileUploadError: null,
          uploadRowErrors: null,
          uploadSavedCount: null,
          uploadValidRowCount: null,
        });
      },

      clearUploadPreview(): void {
        patchState(store, {
          uploadPreviewRows: [],
          uploadParseError: null,
          uploadRowErrors: null,
          uploadSavedCount: null,
          uploadValidRowCount: null,
        });
      },

      async handleUploadFile(file: File): Promise<void> {
        let rows: Record<string, string>[];
        try {
          rows = await excelService.parseFile(file);
        } catch {
          patchState(store, {
            uploadParseError: 'Failed to parse file. Please use the provided template.',
          });
          return;
        }
        if (rows.length === 0) {
          patchState(store, { uploadParseError: 'The file is empty or has no data rows.' });
          return;
        }
        const columns = Object.keys(rows[0]);
        const piId = store.piId() ?? '';
        const type = store.uploadScoresType()!;
        const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
        uploadPreviewState.set({
          piId,
          piCode: store.pi()?.code ?? '',
          type,
          columns,
          rows,
          fileName: file.name,
          metrics,
          projects: store.projects().map((p) => ({ id: p.id, name: p.name })),
        });
        void router.navigate(['/pi', piId, 'upload-preview']);
      },

      async submitUploadedScores(force = false): Promise<void> {
        const piId = store.piId();
        const type = store.uploadScoresType();
        const rows = store.uploadPreviewRows();
        const fileName = store.uploadFileName();
        if (!piId || !type || rows.length === 0) return;

        patchState(store, { uploadSubmitting: true });
        const fileUploadMetadata = fileName ? { fileName } : undefined;

        if (type === 'project-scores') {
          const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
          const clientErrors = collectClientErrors(rows, (row) =>
            validateMetricScoreRow(
              row,
              metrics.map((m) => m.name),
            ),
          );
          if (Object.keys(clientErrors).length > 0) {
            const validRowCount = rows.filter(
              (row, i) => row['Project ID'] && !clientErrors[i],
            ).length;
            patchState(store, {
              uploadSubmitting: false,
              uploadRowErrors: clientErrors,
              uploadValidRowCount: validRowCount,
            });
            return;
          }
          await submitProjectScoresBatch(piId, rows, metrics, fileUploadMetadata, force);
        } else {
          const clientErrors = collectClientErrors(rows, validatePiObjectiveRow);
          if (Object.keys(clientErrors).length > 0) {
            const validRowCount = rows.filter(
              (row, i) => row['Project ID'] && !clientErrors[i],
            ).length;
            patchState(store, {
              uploadSubmitting: false,
              uploadRowErrors: clientErrors,
              uploadValidRowCount: validRowCount,
            });
            return;
          }
          await submitPiObjectiveBatch(piId, rows, fileUploadMetadata, force || undefined);
        }
      },

      async confirmDuplicateUpload(): Promise<void> {
        patchState(store, { duplicateFileUploadError: null });
        const piId = store.piId();
        const type = store.uploadScoresType();
        const rows = store.uploadPreviewRows();
        const fileName = store.uploadFileName();
        if (!piId || !type || rows.length === 0) return;

        const existingErrors = store.uploadRowErrors() ?? {};
        const skipIndices = new Set(Object.keys(existingErrors).map(Number));
        patchState(store, { uploadSubmitting: true });
        const fileUploadMetadata = fileName ? { fileName } : undefined;

        if (type === 'project-scores') {
          const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
          await submitProjectScoresBatch(
            piId,
            rows,
            metrics,
            fileUploadMetadata,
            true,
            skipIndices,
          );
        } else {
          await submitPiObjectiveBatch(piId, rows, fileUploadMetadata, true, skipIndices);
        }
      },

      async submitValidRowsOnly(): Promise<void> {
        const piId = store.piId();
        const type = store.uploadScoresType();
        const rows = store.uploadPreviewRows();
        const fileName = store.uploadFileName();
        const existingErrors = store.uploadRowErrors() ?? {};
        if (!piId || rows.length === 0) return;

        const skipIndices = new Set(Object.keys(existingErrors).map(Number));
        patchState(store, { uploadSubmitting: true, uploadValidRowCount: null });
        const fileUploadMetadata = fileName ? { fileName } : undefined;

        if (type === 'project-scores') {
          const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
          await submitProjectScoresBatch(
            piId,
            rows,
            metrics,
            fileUploadMetadata,
            false,
            skipIndices,
            existingErrors,
          );
        } else {
          await submitPiObjectiveBatch(piId, rows, fileUploadMetadata, undefined, skipIndices);
        }
      },

      dismissValidationChoice(): void {
        patchState(store, { uploadValidRowCount: null });
      },

      cancelDuplicateUpload(): void {
        patchState(store, { duplicateFileUploadError: null });
      },
    };
  }),
);
