import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { CombinedGraphQLErrors } from '@apollo/client';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import { ExcelService } from '@core/services/excel/excel.service';
import type { PiDetailStateExtended, PiDetailTab, UploadScoresType } from '@core/types/store.types';
import type { ProjectScoreResult } from '@core/types/pi.types';
import type { ProjectScore } from '@core/types/project.types';
import type { TableColumn } from '@core/types/table.types';
import { shortMonth } from '@helpers/date.utils';

function validatePiObjectiveRow(row: Record<string, string>): string[] {
  const messages: string[] = [];
  const bv = Number(row['Business Value']);
  const as_ = Number(row['Achievement Score']);
  const bvRaw = row['Business Value'];
  const asRaw = row['Achievement Score'];

  if (!bvRaw || Number.isNaN(bv) || bv <= 0) {
    messages.push('businessValue: Business value must be greater than zero');
  } else if (bv > 10) {
    messages.push('businessValue: Business value must not exceed 10');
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
    objectives: Array<{ objective: string; businessValue: number; achievementScore: number }>;
  }>;
  rowIndexToPreviewIdx: Map<number, number>;
} {
  const grouped = new Map<
    string,
    Array<{
      objective: string;
      businessValue: number;
      achievementScore: number;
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
      objective: row['Objective'] ?? '',
      businessValue: Number(row['Business Value']),
      achievementScore: Number(row['Achievement Score']),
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

export const PiDetailStore = signalStore(
  withState<PiDetailStateExtended>({
    piId: null,
    detailedPi: null,
    activeTab: 'overview',
    projects: [],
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
    piObjectivesScore: null,
    selectedProjectIds: [],
    selectedProjectId: null,
    addProjectDropdownOpen: false,
    openBonusDropdownId: null,
    bonusDropdownPos: { top: 0, left: 0 },
    projectOpenMenuId: null,
    uploadDropdownOpen: false,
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
  }),
  withComputed((store) => {
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);

    const pi = computed(() => store.detailedPi());

    const piPeriod = computed(() => {
      const p = pi();
      if (!p) return '—';
      const start = shortMonth(p.startDate);
      if (!p.endDate) return start;
      return `${start} - ${shortMonth(p.endDate)}`;
    });

    const metricsWithWeights = computed(() => {
      const fw = pi()?.scoringFramework;
      if (!fw) return [] as Array<{ id: string; name: string; weight: number }>;
      return fw.metricConfigurations.map((mc) => ({
        id: mc.metric.id,
        name: mc.metric.name,
        weight: mc.weight * 100,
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
      return [
        { header: 'Projects', cell: (row: ProjectScore) => row.projectName, colWidth: 'w-36' },
        ...metricNames.map((m) => ({
          kind: 'score' as const,
          header: m,
          splitHeader: m.includes(' '),
          cell: (row: ProjectScore) => {
            const val = row.scores?.[m];
            return val === null || val === undefined ? '-' : String(val);
          },
          colWidth: 'w-36',
        })),
      ];
    });

    return {
      pi,
      piPeriod,
      loading: computed(() => piService.loading() || projectsService.loading()),
      metricsWithWeights,
      totalWeight,
      allMetricColumnNames,
      isAllMetricColumnsSelected,
      selectedMetricCount: computed(() => store.draftMetricColumns().length),
      selectedProjectCount: computed(() => store.selectedProjectIds().length),
      addProjectTriggerLabel: computed(() => {
        const count = store.selectedProjectIds().length;
        if (count === 0) return 'Select projects';
        return `${count} project${count > 1 ? 's' : ''} selected`;
      }),
      selectedProjects: computed(() =>
        store.allAvailableProjects().filter((p) => store.selectedProjectIds().includes(p.id)),
      ),
      projectScoreColumns,
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);
    const toast = inject(ToastService);
    const router = inject(Router);
    const excelService = inject(ExcelService);

    const parseScore = (raw: string): number => {
      const value = Number(raw.replace('%', '').trim());
      return Number.isNaN(value) ? 0 : Math.min(100, Math.max(0, value));
    };

    const resetProjectScoresForm = (): void => {
      patchState(store, { metricScoresMap: {}, piObjectivesScore: null });
    };

    const preFillScores = (projectId: string): void => {
      const scoreRow = store.projectScores().find((ps) => ps.id === projectId);
      const metrics = store.metricsWithWeights();
      if (scoreRow) {
        const newScores: Record<string, number> = {};
        metrics.forEach((m) => {
          newScores[m.id] = scoreRow.scores[m.name] ?? 0;
        });
        patchState(store, {
          metricScoresMap: newScores,
          piObjectivesScore: scoreRow.scores['PI Objectives'] ?? null,
        });
      } else {
        resetProjectScoresForm();
      }
    };

    const loadData = async (id: string): Promise<void> => {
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
        });
      } catch {
        toast.error('Failed to load PI details.');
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
        patchState(store, { activeTab: tab });
      },

      updateProjectBonusEligible(id: string, bonusEligible: string): void {
        patchState(store, (state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, bonusEligible } : p)),
        }));
      },

      selectBonusOption(projectId: string, option: string): void {
        patchState(store, (s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId ? { ...p, bonusEligible: option } : p,
          ),
          openBonusDropdownId: null,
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
        try {
          await piService.unassignProjects(piId, [projectId]);
          patchState(store, (state) => ({
            projects: state.projects.filter((p) => p.id !== projectId),
            projectScores: state.projectScores.filter((ps) => ps.id !== projectId),
            pendingDeleteProjectId: null,
          }));
          toast.success('Project removed from PI successfully.');
        } catch {
          patchState(store, { pendingDeleteProjectId: null });
          toast.error('Failed to remove project from PI.');
        }
      },

      async assignProjects(projectIds: string[]): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        try {
          await assignProjectsToPI(piId, projectIds);
        } catch {
          toast.error('Failed to assign projects to PI.');
        }
      },

      async finalizeProject(projectId: string): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        try {
          await piService.computeTargetAchievement(projectId, piId);
          toast.success('Project scores finalized successfully.');
          await loadData(piId);
        } catch {
          toast.error('Failed to finalize project scores.');
        }
      },

      async finalizeAll(): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        try {
          await piService.computePiTargetAchievement(piId);
          toast.success('All project scores finalized successfully.');
          await loadData(piId);
        } catch {
          toast.error('Failed to finalize all project scores.');
        }
      },

      setVisibleColumns(columns: string[]): void {
        patchState(store, { visibleMetricColumns: columns });
      },

      // --- UI state methods ---

      openUploadModal(): void {
        patchState(store, { showUploadModal: true });
      },

      closeUploadModal(): void {
        patchState(store, { showUploadModal: false });
      },

      openAddScoresModal(projectId: string): void {
        patchState(store, { selectedProjectId: projectId, showAddScoresModal: true });
        preFillScores(projectId);
      },

      closeAddScoresModal(): void {
        patchState(store, { showAddScoresModal: false, selectedProjectId: null });
        resetProjectScoresForm();
      },

      openAddProjectModal(): void {
        patchState(store, { showAddProjectModal: true });
      },

      closeAddProjectModal(): void {
        patchState(store, {
          showAddProjectModal: false,
          selectedProjectIds: [],
          addProjectDropdownOpen: false,
        });
      },

      toggleManageColumns(): void {
        patchState(store, (s) => ({ showManageColumns: !s.showManageColumns }));
      },

      setProjectOpenMenuId(id: string | null): void {
        patchState(store, { projectOpenMenuId: id });
      },

      openBonusDropdown(projectId: string, pos: { top: number; left: number }): void {
        patchState(store, (s) => ({
          bonusDropdownPos: pos,
          openBonusDropdownId: s.openBonusDropdownId === projectId ? null : projectId,
        }));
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
        const ids = store.selectedProjectIds();
        const piId = store.piId();
        if (ids.length > 0 && piId) {
          try {
            await assignProjectsToPI(piId, ids);
          } catch {
            toast.error('Failed to assign projects to PI.');
          }
        }
        patchState(store, { showAddProjectModal: false, selectedProjectIds: [] });
      },

      toggleAddProjectDropdown(): void {
        patchState(store, (s) => ({ addProjectDropdownOpen: !s.addProjectDropdownOpen }));
      },

      onScoreInput(metricId: string, raw: string): void {
        const value = parseScore(raw);
        patchState(store, (s) => ({
          metricScoresMap: { ...s.metricScoresMap, [metricId]: value },
        }));
      },

      parseScore(raw: string): number {
        return parseScore(raw);
      },

      async confirmAddScores(): Promise<void> {
        const projectId = store.selectedProjectId();
        const piId = store.piId();

        if (projectId && piId) {
          const scoresMap = store.metricScoresMap();
          const scores = store
            .metricsWithWeights()
            .filter((m) => m.name !== 'PI Objectives')
            .map((m) => ({ metricId: m.id, achievedScore: scoresMap[m.id] ?? 0 }));

          try {
            await piService.submitProjectMetricScores(piId, projectId, scores);
            await loadData(piId);
            toast.success('Project scores saved successfully.');
          } catch {
            toast.error('Failed to save project scores.');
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
        void router.navigate(['/pi', piId, 'objective-scores'], { queryParams: { projectId } });
      },

      toggleUploadDropdown(): void {
        patchState(store, (s) => ({ uploadDropdownOpen: !s.uploadDropdownOpen }));
      },

      closeUploadDropdown(): void {
        patchState(store, { uploadDropdownOpen: false });
      },

      downloadProjectScoresTemplate(): void {
        const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
        const headers = ['Project ID', 'Project Name', ...metrics.map((m) => m.name)];
        const rows = store.projects().map((p) => [p.id, p.name, ...metrics.map(() => '')]);
        excelService.downloadTemplate('project-scores-template.xlsx', headers, rows);
        patchState(store, { uploadDropdownOpen: false });
      },

      downloadPiObjectivesTemplate(): void {
        const headers = [
          'Project ID',
          'Project Name',
          'Objective',
          'Business Value',
          'Achievement Score',
        ];
        const rows = store.projects().map((p) => [p.id, p.name, '', '', '']);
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
        try {
          const rows = await excelService.parseFile(file);
          if (rows.length === 0) {
            patchState(store, { uploadParseError: 'The file is empty or has no data rows.' });
            return;
          }
          const columns = Object.keys(rows[0]);
          patchState(store, {
            uploadPreviewColumns: columns,
            uploadPreviewRows: rows,
            uploadParseError: null,
            uploadFileName: file.name,
          });
        } catch {
          patchState(store, {
            uploadParseError: 'Failed to parse file. Please use the provided template.',
          });
        }
      },

      async submitUploadedScores(force = false): Promise<void> {
        const piId = store.piId();
        const type = store.uploadScoresType();
        const rows = store.uploadPreviewRows();
        const fileName = store.uploadFileName();
        if (!piId || !type || rows.length === 0) return;

        const fileUploadMetadata = fileName ? { fileName } : undefined;
        patchState(store, { uploadSubmitting: true });
        try {
          if (type === 'project-scores') {
            const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
            const metricNames = metrics.map((m) => m.name);
            const clientErrors: Record<number, string[]> = {};
            for (let i = 0; i < rows.length; i++) {
              const row = rows[i];
              if (!row['Project ID']) continue;
              const messages = validateMetricScoreRow(row, metricNames);
              if (messages.length > 0) clientErrors[i] = messages;
            }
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
            const { inputs, inputIndexToPreviewIdx } = buildProjectScoresInputs(rows, metrics);
            const { saved, rowErrors } = await piService.submitBatchProjectMetricScores(
              piId,
              inputs,
              fileUploadMetadata,
              force || undefined,
            );
            if (rowErrors.length === 0) {
              toast.success('Project scores submitted successfully.');
            } else {
              const errorsByPreviewIdx: Record<number, string[]> = {};
              for (const err of rowErrors) {
                const previewIdx = inputIndexToPreviewIdx.get(err.rowIndex);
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
              return;
            }
          } else {
            const clientErrors: Record<number, string[]> = {};
            for (let i = 0; i < rows.length; i++) {
              const row = rows[i];
              if (!row['Project ID']) continue;
              const messages = validatePiObjectiveRow(row);
              if (messages.length > 0) clientErrors[i] = messages;
            }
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
            return;
          }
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
        } catch (error) {
          if (
            CombinedGraphQLErrors.is(error) &&
            error.errors[0]?.extensions?.['code'] === 'DUPLICATE_FILE_UPLOAD'
          ) {
            const ext = error.errors[0].extensions as {
              uploadedAt: string;
              uploadedBy: string;
              recordCount: number;
            };
            patchState(store, {
              uploadSubmitting: false,
              duplicateFileUploadError: {
                uploadedAt: ext['uploadedAt'],
                uploadedBy: ext['uploadedBy'],
                recordCount: ext['recordCount'],
              },
            });
          } else {
            toast.error('Failed to submit scores. Please check the data and try again.');
            patchState(store, { uploadSubmitting: false });
          }
        }
      },

      async confirmDuplicateUpload(): Promise<void> {
        patchState(store, { duplicateFileUploadError: null });
        const piId = store.piId();
        const type = store.uploadScoresType();
        const rows = store.uploadPreviewRows();
        const fileName = store.uploadFileName();
        if (!piId || !type || rows.length === 0) return;

        const fileUploadMetadata = fileName ? { fileName } : undefined;
        patchState(store, { uploadSubmitting: true });
        try {
          if (type === 'project-scores') {
            const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
            const existingErrors = store.uploadRowErrors();
            const skipIndices = existingErrors
              ? new Set(Object.keys(existingErrors).map(Number))
              : new Set<number>();
            const { inputs, inputIndexToPreviewIdx } = buildProjectScoresInputs(
              rows,
              metrics,
              skipIndices,
            );
            const { saved, rowErrors } = await piService.submitBatchProjectMetricScores(
              piId,
              inputs,
              fileUploadMetadata,
              true,
            );
            if (rowErrors.length === 0) {
              toast.success('Project scores submitted successfully.');
            } else {
              const errorsByPreviewIdx: Record<number, string[]> = {};
              for (const err of rowErrors) {
                const previewIdx = inputIndexToPreviewIdx.get(err.rowIndex);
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
              return;
            }
          } else {
            const existingErrors = store.uploadRowErrors();
            const skipIndices = existingErrors
              ? new Set(Object.keys(existingErrors).map(Number))
              : new Set<number>();
            await submitPiObjectiveBatch(piId, rows, fileUploadMetadata, true, skipIndices);
            return;
          }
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
        } catch {
          toast.error('Failed to submit scores. Please check the data and try again.');
          patchState(store, { uploadSubmitting: false });
        }
      },

      async submitValidRowsOnly(): Promise<void> {
        const piId = store.piId();
        const type = store.uploadScoresType();
        const rows = store.uploadPreviewRows();
        const fileName = store.uploadFileName();
        const rowErrors = store.uploadRowErrors() ?? {};
        if (!piId || rows.length === 0) return;

        const skipIndices = new Set(Object.keys(rowErrors).map(Number));
        const fileUploadMetadata = fileName ? { fileName } : undefined;
        // Keep uploadRowErrors so confirmDuplicateUpload can recover skipIndices if needed.
        patchState(store, { uploadSubmitting: true, uploadValidRowCount: null });

        if (type === 'project-scores') {
          try {
            const metrics = store.metricsWithWeights().filter((m) => m.name !== 'PI Objectives');
            const { inputs, inputIndexToPreviewIdx } = buildProjectScoresInputs(
              rows,
              metrics,
              skipIndices,
            );
            const { saved, rowErrors: serverRowErrors } =
              await piService.submitBatchProjectMetricScores(piId, inputs, fileUploadMetadata);
            if (serverRowErrors.length === 0) {
              toast.success('Project scores submitted successfully.');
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
            } else {
              const newErrorsByPreviewIdx: Record<number, string[]> = {};
              for (const err of serverRowErrors) {
                const previewIdx = inputIndexToPreviewIdx.get(err.rowIndex);
                if (previewIdx !== undefined) newErrorsByPreviewIdx[previewIdx] = err.messages;
              }
              if (saved.length > 0) {
                toast.success(`${saved.length} row(s) saved successfully.`);
                await loadData(piId);
              }
              patchState(store, {
                uploadSubmitting: false,
                duplicateFileUploadError: null,
                uploadRowErrors: { ...rowErrors, ...newErrorsByPreviewIdx },
                uploadSavedCount: saved.length,
                uploadValidRowCount: null,
              });
            }
          } catch (error) {
            if (
              CombinedGraphQLErrors.is(error) &&
              error.errors[0]?.extensions?.['code'] === 'DUPLICATE_FILE_UPLOAD'
            ) {
              const ext = error.errors[0].extensions as {
                uploadedAt: string;
                uploadedBy: string;
                recordCount: number;
              };
              patchState(store, {
                uploadSubmitting: false,
                duplicateFileUploadError: {
                  uploadedAt: ext['uploadedAt'],
                  uploadedBy: ext['uploadedBy'],
                  recordCount: ext['recordCount'],
                },
              });
            } else {
              toast.error('Failed to submit scores. Please check the data and try again.');
              patchState(store, { uploadSubmitting: false });
            }
          }
        } else {
          try {
            await submitPiObjectiveBatch(piId, rows, fileUploadMetadata, undefined, skipIndices);
          } catch (error) {
            if (
              CombinedGraphQLErrors.is(error) &&
              error.errors[0]?.extensions?.['code'] === 'DUPLICATE_FILE_UPLOAD'
            ) {
              const ext = error.errors[0].extensions as {
                uploadedAt: string;
                uploadedBy: string;
                recordCount: number;
              };
              patchState(store, {
                uploadSubmitting: false,
                duplicateFileUploadError: {
                  uploadedAt: ext['uploadedAt'],
                  uploadedBy: ext['uploadedBy'],
                  recordCount: ext['recordCount'],
                },
              });
            } else {
              toast.error('Failed to submit scores. Please check the data and try again.');
              patchState(store, { uploadSubmitting: false });
            }
          }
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
