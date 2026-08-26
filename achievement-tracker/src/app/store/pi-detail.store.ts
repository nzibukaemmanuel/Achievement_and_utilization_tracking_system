import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import { formatPercent } from '@helpers/math.utils';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import { ExcelService } from '@core/services/excel/excel.service';
import type { PiDetailStateExtended, PiDetailTab, UploadScoresType } from '@core/types/store.types';
import type { ProjectScoreResult } from '@core/types/pi.types';
import type { BonusEligibility, ProjectScore } from '@core/types/project.types';
import type { TableColumn } from '@core/types/table.types';
import { formatDate } from '@angular/common';
import { formatDateLong, formatDateShort } from '@helpers/date.utils';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import { BONUS_ELIGIBILITY_OPTIONS } from '@core/data/resource.data';
import { ProjectType } from '@core/enum/project-type.enum';

const NOT_ASSIGNABLE_TO_PI_MESSAGE = 'Only internal projects can be assigned to a PI period.';

function isAssignableToPi(bonusEligible: string): boolean {
  return !(BONUS_ELIGIBILITY_OPTIONS as readonly string[]).includes(bonusEligible);
}

function resolveMetricScore(
  metricScores: Array<{ metricName: string; achievedScore: number | null }>,
  metricName: string,
): number | string {
  return metricScores.find((ms) => ms.metricName === metricName)?.achievedScore ?? '';
}

function validatePiObjectiveRow(row: Record<string, string>): string[] {
  const messages: string[] = [];
  const bv = Number(row['Business Value Rank']);
  const as_ = Number(row['Objective Score']);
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
    inputIndexToPreviewIdx.set(inputs.length, i);
    inputs.push({
      projectId: row['Project ID'],
      scores: metrics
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
      achievementScore: Number(row['Objective Score']),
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
    projectsTableRows: [],
    projectsTableMeta: { totalElements: 0, totalPages: 1, currentPage: 0 },
    projectsTableLoading: false,
    projectsPageSize: PAGE_SIZE,
    allAvailableProjects: [],
    projectScores: [],
    metricColumns: [],
    visibleMetricColumns: [],
    pendingDeleteProjectId: null,
    showUploadModal: false,
    showAddScoresModal: false,
    showAddProjectModal: false,
    showManageColumns: false,
    draftMetricColumns: [],
    metricScoresMap: {},
    metricScoreErrors: {},
    linkedSonarProjects: [],
    piObjectivesScore: null,
    selectedProjectIds: [],
    selectedProjectId: null,
    projectSearchQuery: '',
    addProjectDropdownOpen: false,
    openBonusDropdownId: null,
    bonusDropdownPos: { top: 0, bottom: null, left: 0 },
    projectOpenMenuId: null,
    projectCurrentPage: 1,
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

    const metricsWithWeights = computed(() => {
      const fw = pi()?.scoringFramework;
      if (!fw) return [] as Array<{ id: string; name: string; weight: number }>;
      return fw.metricConfigurations.map((mc) => ({
        id: mc.metric.id,
        name: mc.metric.name,
        weight: mc.weight,
      }));
    });

    const totalWeight = computed(() => metricsWithWeights().reduce((sum, m) => sum + m.weight, 0));

    const allMetricColumnNames = computed(() => [...store.metricColumns(), 'Target Achievement']);

    const isAllMetricColumnsSelected = computed(
      () =>
        store.draftMetricColumns().length > 0 &&
        store.draftMetricColumns().length === allMetricColumnNames().length,
    );

    const projectScoreColumns = computed<readonly TableColumn<ProjectScore>[]>(() => {
      const visible = store.visibleMetricColumns();
      const allColumns = allMetricColumnNames();
      const metricNames =
        visible.length > 0 ? allColumns.filter((m) => visible.includes(m)) : allColumns;
      const isEditing = store.isEditingScores();

      return [
        { header: 'Projects', cell: (row: ProjectScore) => row.projectName, colWidth: 'w-36' },
        ...metricNames.map((m): TableColumn<ProjectScore> => {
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
            };
          }
          return {
            header: m,
            splitHeader: m.includes(' '),
            cell: (row: ProjectScore) => formatPercent(row.scores?.[m]),
            colWidth: 'w-36',
          };
        }),
      ];
    });

    const projectTotalPages = computed(() => Math.max(1, store.projectsTableMeta().totalPages));

    return {
      pi,
      piPeriod,
      loading: computed(() => store.isDetailedLoading()),
      metricsWithWeights,
      totalWeight,
      allMetricColumnNames,
      isAllMetricColumnsSelected,
      selectedMetricCount: computed(() => store.draftMetricColumns().length),
      selectedProjectCount: computed(() => store.selectedProjectIds().length),
      assignedProjectIds: computed(() => new Set(store.projects().map((p) => p.id))),
      filteredAvailableProjects: computed(() => {
        const assignable = store
          .allAvailableProjects()
          .filter((p) => p.type === ProjectType.Internal && isAssignableToPi(p.bonusEligible));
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
              p.type === ProjectType.Internal &&
              isAssignableToPi(p.bonusEligible) &&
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
      paginatedProjects: computed(() => store.projectsTableRows()),
      projectPageRangeEnd: computed(() =>
        Math.min(
          store.projectCurrentPage() * store.projectsPageSize(),
          store.projectsTableMeta().totalElements,
        ),
      ),
      projectPageNumbers: computed(() =>
        buildPageNumbers(projectTotalPages(), store.projectCurrentPage()),
      ),
      projectsTotalElements: computed(() => store.projectsTableMeta().totalElements),
      projectScoresTotalPages: computed(() =>
        Math.max(1, Math.ceil(store.projectScores().length / store.projectScoresPageSize())),
      ),
      paginatedProjectScores: computed(() => {
        const page = store.projectScoresCurrentPage();
        const size = store.projectScoresPageSize();
        const start = (page - 1) * size;
        return store.projectScores().slice(start, start + size);
      }),
      projectScoresPageRangeEnd: computed(() =>
        Math.min(
          store.projectScoresCurrentPage() * store.projectScoresPageSize(),
          store.projectScores().length,
        ),
      ),
      projectScoresPageNumbers: computed(() =>
        buildPageNumbers(
          Math.max(1, Math.ceil(store.projectScores().length / store.projectScoresPageSize())),
          store.projectScoresCurrentPage(),
        ),
      ),
      canComputeAll: computed(() => {
        const metricColumns = store.metricColumns();
        const scores = store.projectScores();
        if (metricColumns.length === 0 || scores.length === 0) return false;
        return scores.every((score) => metricColumns.every((m) => score.scores?.[m] != null));
      }),
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);
    const sonarProjectsService = inject(SonarProjectsService);
    const toast = inject(ToastService);
    const router = inject(Router);
    const excelService = inject(ExcelService);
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
        piObjectivesScore: null,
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
        piObjectivesScore: scoreRow?.scores['PI Objectives'] ?? null,
      });
    };

    const loadProjectsTablePage = async (piId: string): Promise<void> => {
      patchState(store, { projectsTableLoading: true });
      try {
        const { content, meta } = await projectsService.getProjectsPageByPeriod(
          piId,
          store.projectCurrentPage(),
          store.projectsPageSize(),
        );
        patchState(store, {
          projectsTableRows: content.map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            bonusEligible: p.bonusEligibility ?? 'Unspecified',
          })),
          projectsTableMeta: meta,
        });
      } finally {
        patchState(store, { projectsTableLoading: false });
      }
    };

    const loadData = async (id: string): Promise<void> => {
      patchState(store, { isDetailedLoading: true });
      try {
        const detailedPi = await piService.getById(id);
        patchState(store, { detailedPi });

        const [, allProjectsData, scoresData] = await Promise.all([
          projectsService.loadByPiPeriod(id),
          projectsService.getAllProjects(),
          piService.getProjectScores(id),
        ]);

        const mappedScores: ProjectScore[] = scoresData.projectScores.map(
          (res: ProjectScoreResult) => {
            const scores: Record<string, number | null> = {
              'Target Achievement': res.targetAchievement,
            };
            scoresData.metricColumns.forEach((col, index) => {
              const metricScore = res.metricScores[index];
              scores[col] = metricScore ? metricScore.achievedScore : 0;
            });
            return {
              id: res.project.id,
              projectName: res.project.name,
              scores,
            };
          },
        );

        const allColumnNames = [...scoresData.metricColumns, 'Target Achievement'];
        const currentVisible = store.visibleMetricColumns();

        patchState(store, {
          metricColumns: scoresData.metricColumns,
          projectScores: mappedScores,
          projects: projectsService.projects().map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            bonusEligible: p.bonusEligibility ?? 'Unspecified',
          })),
          allAvailableProjects: allProjectsData.map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            bonusEligible: p.bonusEligibility ?? 'Unspecified',
          })),
          visibleMetricColumns: currentVisible.length === 0 ? allColumnNames : currentVisible,
          draftMetricColumns: currentVisible.length === 0 ? allColumnNames : [...currentVisible],
          projectCurrentPage: 1,
          projectScoresCurrentPage: 1,
        });
        await loadProjectsTablePage(id);
      } finally {
        patchState(store, { isDetailedLoading: false });
      }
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

    return {
      async load(id: string): Promise<void> {
        patchState(store, { piId: id });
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

      updateProjectBonusEligible(id: string, bonusEligible: string): void {
        patchState(store, (state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, bonusEligible } : p)),
        }));
      },

      async selectBonusOption(projectId: string, option: string): Promise<void> {
        const project = store.projects().find((p) => p.id === projectId);
        patchState(store, { openBonusDropdownId: null });
        if (project?.type === 'Internal' && option !== 'Internal Approved') return;

        await projectsService.updateBonusEligibility(projectId, option as BonusEligibility);
        const updated = projectsService.projects().find((p) => p.id === projectId);
        if (!updated) return;
        const persisted = updated.bonusEligibility ?? 'Unspecified';
        patchState(store, (s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId ? { ...p, bonusEligible: persisted } : p,
          ),
          allAvailableProjects: s.allAvailableProjects.map((p) =>
            p.id === projectId ? { ...p, bonusEligible: persisted } : p,
          ),
          projectsTableRows: s.projectsTableRows.map((p) =>
            p.id === projectId ? { ...p, bonusEligible: persisted } : p,
          ),
        }));
      },

      openDeleteConfirm(id: string): void {
        patchState(store, { pendingDeleteProjectId: id });
      },

      cancelDelete(): void {
        patchState(store, { pendingDeleteProjectId: null });
      },

      async removeProject(): Promise<void> {
        const piId = store.piId();
        const projectId = store.pendingDeleteProjectId();
        if (!piId || !projectId) return;
        await piService.unassignProjects(piId, [projectId]);
        patchState(store, (state) => ({
          projects: state.projects.filter((p) => p.id !== projectId),
          projectScores: state.projectScores.filter((ps) => ps.id !== projectId),
          pendingDeleteProjectId: null,
        }));
        toast.success('Project removed from PI successfully.');
        await loadProjectsTablePage(piId);
      },

      async assignProjects(projectIds: string[]): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        const bonusEligibleById = new Map(
          store.allAvailableProjects().map((p) => [p.id, p.bonusEligible]),
        );
        const assignableIds = projectIds.filter((id) =>
          isAssignableToPi(bonusEligibleById.get(id) ?? ''),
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
        await piService.computePiTargetAchievement(piId);
        toast.success('Project scores computed successfully for all projects.');
        await loadData(piId);
      },

      async computeAllFeedbackScores(): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        await piService.computeProjectFeedbackScores(piId);
        toast.success('Feedback scores computed successfully.');
        await loadData(piId);
      },

      async exportTargetAchievement(): Promise<void> {
        const piId = store.piId();
        if (!piId || store.pi()?.status !== 'COMPLETED') return;
        patchState(store, { isExporting: true });
        try {
          const data = await piService.getPiTargetAchievementExportData(piId);
          const metricNames = data.metrics.map((m) => m.name);
          const metadataRows = [
            ['PI Period', data.piPeriod.code],
            ['Scoring Framework', data.scoringFramework.name],
            ['Generated At', formatDate(data.generatedAt, 'd MMM y', 'en-GB')],
            ['Generated By', data.generatedBy],
          ];
          const dataHeaders = ['Project', ...metricNames, 'Target Achievement', 'Calculation Date'];
          const dataRows = data.projectAchievements.map((pa) => [
            pa.project.name,
            ...metricNames.map((name) => resolveMetricScore(pa.metricScores, name)),
            pa.targetAchievementScore ?? '',
            formatDate(pa.calculationDate, 'd MMM y', 'en-GB'),
          ]);
          const date = formatDateLong(data.generatedAt).replaceAll(' ', '-');
          excelService.downloadExport(
            `pi-achievement-${data.piPeriod.code}-${date}.xlsx`,
            metadataRows,
            dataHeaders,
            dataRows,
          );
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

      async openAddScoresModal(projectId: string): Promise<void> {
        patchState(store, { selectedProjectId: projectId, showAddScoresModal: true });
        preFillScores(projectId);
        const linked = await sonarProjectsService.fetchLinkedByProject(projectId);
        patchState(store, { linkedSonarProjects: linked });
      },

      closeAddScoresModal(): void {
        patchState(store, { showAddScoresModal: false, selectedProjectId: null });
        resetProjectScoresForm();
      },

      openAddProjectModal(): void {
        patchState(store, {
          showAddProjectModal: true,
          selectedProjectIds: store.projects().map((p) => p.id),
          projectSearchQuery: '',
        });
      },

      closeAddProjectModal(): void {
        patchState(store, {
          showAddProjectModal: false,
          selectedProjectIds: [],
          projectSearchQuery: '',
          addProjectDropdownOpen: false,
        });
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

      openBonusDropdown(
        projectId: string,
        pos: { top: number | null; bottom: number | null; left: number },
      ): void {
        patchState(store, (s) => ({
          bonusDropdownPos: pos,
          openBonusDropdownId: s.openBonusDropdownId === projectId ? null : projectId,
        }));
      },

      setProjectPage(page: number): void {
        patchState(store, { projectCurrentPage: page });
        const piId = store.piId();
        if (piId) void loadProjectsTablePage(piId);
      },

      nextProjectPage(): void {
        const total = store.projectTotalPages();
        const next = Math.min(store.projectCurrentPage() + 1, total);
        if (next === store.projectCurrentPage()) return;
        patchState(store, { projectCurrentPage: next });
        const piId = store.piId();
        if (piId) void loadProjectsTablePage(piId);
      },

      prevProjectPage(): void {
        const prev = Math.max(store.projectCurrentPage() - 1, 1);
        if (prev === store.projectCurrentPage()) return;
        patchState(store, { projectCurrentPage: prev });
        const piId = store.piId();
        if (piId) void loadProjectsTablePage(piId);
      },

      setProjectsPageSize(size: number): void {
        patchState(store, { projectsPageSize: size, projectCurrentPage: 1 });
        const piId = store.piId();
        if (piId) void loadProjectsTablePage(piId);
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
          openBonusDropdownId: null,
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
        const bonusEligibleById = new Map(
          store.allAvailableProjects().map((p) => [p.id, p.bonusEligible]),
        );
        const assignableIds = newIds.filter((id) =>
          isAssignableToPi(bonusEligibleById.get(id) ?? ''),
        );
        if (assignableIds.length < newIds.length) {
          toast.error(NOT_ASSIGNABLE_TO_PI_MESSAGE);
        }
        const piId = store.piId();
        try {
          if (assignableIds.length > 0 && piId) {
            await assignProjectsToPI(piId, assignableIds);
          }
        } catch (error) {
          void error;
        } finally {
          patchState(store, { showAddProjectModal: false, selectedProjectIds: [] });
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
          const scores = store
            .metricsWithWeights()
            .filter((m) => m.name !== 'PI Objectives')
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
            const scores = metrics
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
        const internalApprovedProjects = store
          .projects()
          .filter((p) => p.bonusEligible === 'Internal Approved');
        const rows = internalApprovedProjects.map((p) => [p.id, p.name, ...metrics.map(() => '')]);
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
        const internalApprovedProjects = store
          .projects()
          .filter((p) => p.bonusEligible === 'Internal Approved');
        const rows = internalApprovedProjects.map((p) => [p.id, p.name, '', '', '', '', '']);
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
