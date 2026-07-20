import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import { ProjectType } from '@core/enum/project-type.enum';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusPeriodDetailState, BonusPeriodDetailTab } from '@core/types/store.types';
import type { BonusPeriodProjectScore } from '@core/types/bonus-period.types';

const NOT_ASSIGNABLE_TO_BONUS_PERIOD_MESSAGE =
  'Only external projects can be added to a Utilization Period.';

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
    showAddProjectModal: false,
    selectedProjectIds: [],
    projectSearchQuery: '',
    addProjectDropdownOpen: false,
    allAvailableProjects: [],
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

    const assignedProjectIds = computed(
      () => new Set(store.clientProjectScores().map((p) => p.id)),
    );

    const availableClientProjects = computed(() =>
      store.allAvailableProjects().filter((p) => p.type === ProjectType.Client),
    );

    const filteredAvailableProjects = computed(() => {
      const query = store.projectSearchQuery().trim().toLowerCase();
      if (!query) return availableClientProjects();
      return availableClientProjects().filter((p) => p.name.toLowerCase().includes(query));
    });

    const newlySelectedProjectCount = computed(
      () => store.selectedProjectIds().filter((id) => !assignedProjectIds().has(id)).length,
    );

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
      assignedProjectIds,
      filteredAvailableProjects,
      newlySelectedProjectCount,
      addProjectTriggerLabel: computed(() => {
        const count = newlySelectedProjectCount();
        if (count === 0) return 'Select projects';
        return `${count} project${count > 1 ? 's' : ''} selected`;
      }),
      selectedProjects: computed(() => {
        const assignedIds = assignedProjectIds();
        return availableClientProjects().filter(
          (p) => store.selectedProjectIds().includes(p.id) && !assignedIds.has(p.id),
        );
      }),
    };
  }),
  withMethods((store) => {
    const bonusPeriodService = inject(BonusPeriodService);
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);
    const toast = inject(ToastService);

    const loadData = async (id: string): Promise<void> => {
      patchState(store, { detailLoading: true });
      try {
        const detailedBonusPeriod = await bonusPeriodService.getById(id);
        patchState(store, { detailedBonusPeriod });

        const piPeriod = detailedBonusPeriod.piPeriod;
        if (!piPeriod) {
          patchState(store, { clientProjectScores: [], internalProjectScores: [] });
          return;
        }

        const [, scoresData, allAvailableProjects] = await Promise.all([
          projectsService.loadByPiPeriod(piPeriod.id),
          piService.getProjectScores(piPeriod.id),
          projectsService.getAllProjects(),
        ]);

        patchState(store, { allAvailableProjects });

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
    };

    return {
      async load(id: string): Promise<void> {
        patchState(store, { bonusPeriodId: id });
        await loadData(id);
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

      openAddProjectModal(): void {
        patchState(store, {
          showAddProjectModal: true,
          selectedProjectIds: store.clientProjectScores().map((p) => p.id),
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

      toggleAddProjectDropdown(): void {
        patchState(store, (s) => ({ addProjectDropdownOpen: !s.addProjectDropdownOpen }));
      },

      closeAllDropdowns(): void {
        patchState(store, { addProjectDropdownOpen: false });
      },

      async confirmAddProjects(): Promise<void> {
        if (store.detailedBonusPeriod()?.status === 'FINALIZED') {
          toast.error('Not available for a finalized Utilization Period.');
          patchState(store, { showAddProjectModal: false, selectedProjectIds: [] });
          return;
        }

        const bonusPeriodId = store.bonusPeriodId();
        const assignedIds = new Set(store.clientProjectScores().map((p) => p.id));
        const newIds = store.selectedProjectIds().filter((id) => !assignedIds.has(id));

        const typeById = new Map(store.allAvailableProjects().map((p) => [p.id, p.type]));
        const assignableIds = newIds.filter((id) => typeById.get(id) === ProjectType.Client);
        if (assignableIds.length < newIds.length) {
          toast.error(NOT_ASSIGNABLE_TO_BONUS_PERIOD_MESSAGE);
        }

        if (bonusPeriodId && assignableIds.length > 0) {
          await bonusPeriodService.assignClientProjects(bonusPeriodId, assignableIds);
          toast.success('Project(s) added to Utilization Period successfully.');
          await loadData(bonusPeriodId);
        }
        patchState(store, { showAddProjectModal: false, selectedProjectIds: [] });
      },
    };
  }),
);
