import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ProjectType } from '@core/enum/project-type.enum';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusPeriodDetailState, BonusPeriodDetailTab } from '@core/types/store.types';
import type { BonusPeriodProjectScore } from '@core/types/bonus-period.types';

export const BonusPeriodDetailStore = signalStore(
  withState<BonusPeriodDetailState>({
    bonusPeriodId: null,
    detailedBonusPeriod: null,
    activeTab: 'client',
    clientCurrentPage: 1,
    internalCurrentPage: 1,
    clientProjectScores: [],
    internalProjectScores: [],
    detailLoading: false,
  }),
  withComputed((store) => {
    const bonusPeriod = computed(() => store.detailedBonusPeriod());

    const activeCount = computed(() =>
      store.activeTab() === 'client'
        ? store.clientProjectScores().length
        : store.internalProjectScores().length,
    );

    const activeCurrentPage = computed(() =>
      store.activeTab() === 'client' ? store.clientCurrentPage() : store.internalCurrentPage(),
    );

    const totalPages = computed(() => Math.max(1, Math.ceil(activeCount() / PAGE_SIZE)));

    return {
      bonusPeriod,
      loading: computed(() => store.detailLoading()),
      totalProjects: activeCount,
      totalPages,
      currentPage: activeCurrentPage,
      pageRangeEnd: computed(() => Math.min(activeCurrentPage() * PAGE_SIZE, activeCount())),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), activeCurrentPage())),
      paginatedClientProjects: computed(() => {
        const start = (store.clientCurrentPage() - 1) * PAGE_SIZE;
        return store.clientProjectScores().slice(start, start + PAGE_SIZE);
      }),
      paginatedInternalProjectScores: computed(() => {
        const start = (store.internalCurrentPage() - 1) * PAGE_SIZE;
        return store.internalProjectScores().slice(start, start + PAGE_SIZE);
      }),
    };
  }),
  withMethods((store) => {
    const bonusPeriodService = inject(BonusPeriodService);
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);

    return {
      async load(id: string): Promise<void> {
        patchState(store, { bonusPeriodId: id, detailLoading: true });
        try {
          const detailedBonusPeriod = await bonusPeriodService.getById(id);
          patchState(store, { detailedBonusPeriod });

          const piPeriod = detailedBonusPeriod.piPeriod;
          if (!piPeriod) {
            patchState(store, { clientProjectScores: [], internalProjectScores: [] });
            return;
          }

          const [, scoresData] = await Promise.all([
            projectsService.loadByPiPeriod(piPeriod.id),
            piService.getProjectScores(piPeriod.id),
          ]);

          const targetAchievementByProjectId = new Map(
            scoresData.projectScores.map((ps) => [ps.project.id, ps.targetAchievement]),
          );
          const assignedClientProjectIds = new Set(
            detailedBonusPeriod.clientProjects.map((p) => p.id),
          );

          const clientProjectScores: BonusPeriodProjectScore[] = [];
          const internalProjectScores: BonusPeriodProjectScore[] = [];

          for (const project of projectsService.projects()) {
            const targetAchievement = targetAchievementByProjectId.get(project.id) ?? 0;
            if (project.type === ProjectType.Client && assignedClientProjectIds.has(project.id)) {
              clientProjectScores.push({ id: project.id, name: project.name, targetAchievement });
            } else if (project.type === ProjectType.Internal) {
              internalProjectScores.push({
                id: project.id,
                name: project.name,
                targetAchievement,
              });
            }
          }

          patchState(store, { clientProjectScores, internalProjectScores });
        } finally {
          patchState(store, { detailLoading: false });
        }
      },
      setTab(tab: BonusPeriodDetailTab): void {
        patchState(store, { activeTab: tab });
      },
      goToPage(page: number): void {
        patchState(store, (s) =>
          s.activeTab === 'client' ? { clientCurrentPage: page } : { internalCurrentPage: page },
        );
      },
      nextPage(): void {
        const max = store.totalPages();
        patchState(store, (s) =>
          s.activeTab === 'client'
            ? { clientCurrentPage: Math.min(s.clientCurrentPage + 1, max) }
            : { internalCurrentPage: Math.min(s.internalCurrentPage + 1, max) },
        );
      },
      prevPage(): void {
        patchState(store, (s) =>
          s.activeTab === 'client'
            ? { clientCurrentPage: Math.max(s.clientCurrentPage - 1, 1) }
            : { internalCurrentPage: Math.max(s.internalCurrentPage - 1, 1) },
        );
      },
    };
  }),
);
