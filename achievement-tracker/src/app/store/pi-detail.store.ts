import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { PiDetailState, PiDetailTab } from '@core/types/store.types';
import type { Pi, ProjectScoreResult } from '@core/types/pi.types';
import type { ProjectScore } from '@core/types/project.types';
import { shortMonth } from '@core/data/date.data';

type PiDetailStateExtended = PiDetailState & {
  detailedPi: Pi | null;
  pendingDeleteProjectId: string | null;
};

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

    return {
      pi,
      piPeriod,
      loading: computed(() => piService.loading() || projectsService.loading()),
      metricsWithWeights,
      totalWeight,
    };
  }),
  withMethods((store) => {
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);
    const toast = inject(ToastService);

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

        patchState(store, {
          metricColumns: scoresData.metricColumns,
          projectScores: mappedScores,
          projects: projectsService.projects().map((p) => ({
            id: p.id,
            name: p.name,
            type: p.projectType,
            bonusEligible: p.bonusEligibility,
          })),
          allAvailableProjects: allProjectsData.map((p) => ({
            id: p.id,
            name: p.name,
            type: p.projectType,
            bonusEligible: p.bonusEligibility,
          })),
        });

        if (store.visibleMetricColumns().length === 0) {
          patchState(store, {
            visibleMetricColumns: [...scoresData.metricColumns, 'Target Achievement'],
          });
        }
      } catch {
        toast.error('Failed to load PI details.');
      }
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
          await piService.assignProjects(piId, projectIds);
          toast.success('Projects assigned to PI successfully.');
          // Reload to get updated projects and scores
          await loadData(piId);
        } catch {
          toast.error('Failed to assign projects to PI.');
        }
      },
      async finalizeProject(projectId: string): Promise<void> {
        const piId = store.piId();
        if (!piId) return;
        try {
          await piService.finalizeProjectScores(projectId, piId);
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
          await piService.finalizeAllProjectScores(piId);
          toast.success('All project scores finalized successfully.');
          await loadData(piId);
        } catch {
          toast.error('Failed to finalize all project scores.');
        }
      },
      async addPiObjectiveScore(
        projectId: string,
        businessValue: number,
        achievementScore: number,
      ): Promise<void> {
        try {
          await piService.addPiObjectiveScore(projectId, businessValue, achievementScore);
          toast.success('PI objective score added successfully.');
          const piId = store.piId();
          if (piId) await loadData(piId);
        } catch {
          toast.error('Failed to add PI objective score.');
        }
      },
      setVisibleColumns(columns: string[]): void {
        patchState(store, { visibleMetricColumns: columns });
      },
    };
  }),
);
