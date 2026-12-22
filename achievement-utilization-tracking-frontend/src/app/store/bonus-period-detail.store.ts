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
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { CAP_OVERRIDE_HISTORY } from '@graphql/queries/bonus-period.queries';
import { LARGE_PAGE } from '@core/data/resource.data';
import { ProjectStatus } from '@core/types/project.types';

const NOT_ASSIGNABLE_TO_BONUS_PERIOD_MESSAGE =
  'Only external projects can be added to a Utilization Period.';

const EMPTY_PAGE_META = { totalElements: 0, totalPages: 1, currentPage: 0 };

const CLIENT_PROJECT_TARGET_ACHIEVEMENT = 100;

export const BonusPeriodDetailStore = signalStore(
  withState<BonusPeriodDetailState>({
    bonusPeriodId: null,
    detailedBonusPeriod: null,
    activeTab: 'client',
    clientCurrentPage: 1,
    internalCurrentPage: 1,
    pageSize: PAGE_SIZE,
    clientProjectScores: [],
    internalProjectScores: [],
    detailLoading: false,
    showAddProjectModal: false,
    selectedProjectIds: [],
    projectSearchQuery: '',
    addProjectDropdownOpen: false,
    availableClientProjects: [],
    availableProjectsLoading: false,
    capHistoryItems: [],
    capHistoryPage: 1,
    capHistoryPageSize: PAGE_SIZE,
    capHistoryMeta: EMPTY_PAGE_META,
    capHistorySearch: '',
    historyLoading: false,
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

    const totalPages = computed(() => Math.max(1, Math.ceil(activeCount() / store.pageSize())));

    const assignedProjectIds = computed(
      () => new Set(store.clientProjectScores().map((p) => p.id)),
    );

    const filteredAvailableProjects = computed(() => {
      const query = store.projectSearchQuery().trim().toLowerCase();
      const projects = store.availableClientProjects();
      if (!query) return projects;
      return projects.filter((p) => p.name.toLowerCase().includes(query));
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
      pageRangeEnd: computed(() => Math.min(activeCurrentPage() * store.pageSize(), activeCount())),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), activeCurrentPage())),
      paginatedClientProjects: computed(() => {
        const size = store.pageSize();
        const start = (store.clientCurrentPage() - 1) * size;
        return store.clientProjectScores().slice(start, start + size);
      }),
      paginatedInternalProjectScores: computed(() => {
        const size = store.pageSize();
        const start = (store.internalCurrentPage() - 1) * size;
        return store.internalProjectScores().slice(start, start + size);
      }),
      capHistoryPageNumbers: computed(() =>
        buildPageNumbers(Math.max(1, store.capHistoryMeta().totalPages), store.capHistoryPage()),
      ),
      capHistoryPageRangeEnd: computed(() =>
        Math.min(
          store.capHistoryPage() * store.capHistoryPageSize(),
          store.capHistoryMeta().totalElements,
        ),
      ),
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
        return store
          .availableClientProjects()
          .filter((p) => store.selectedProjectIds().includes(p.id) && !assignedIds.has(p.id));
      }),
    };
  }),
  withMethods((store) => {
    const bonusPeriodService = inject(BonusPeriodService);
    const piService = inject(PiService);
    const projectsService = inject(ProjectsService);
    const toast = inject(ToastService);
    const apollo = inject(Apollo);

    const PAGE_INPUT = (page: number) => ({
      page: page - 1,
      pageSize: store.capHistoryPageSize(),
      sortBy: 'performedAt',
      sortDirection: 'DESC' as const,
    });

    const loadData = async (id: string): Promise<void> => {
      patchState(store, { detailLoading: true });
      try {
        const detailedBonusPeriod = await bonusPeriodService.getById(id);
        patchState(store, { detailedBonusPeriod });

        const clientProjectScores: BonusPeriodProjectScore[] =
          detailedBonusPeriod.clientProjects.map((project) => ({
            id: project.id,
            name: project.name,
            targetAchievement: CLIENT_PROJECT_TARGET_ACHIEVEMENT,
          }));

        const piPeriod = detailedBonusPeriod.piPeriod;
        if (!piPeriod) {
          patchState(store, { clientProjectScores, internalProjectScores: [] });
          return;
        }

        // The scores are scoped to a framework, so ask for each framework the PI uses.
        const [, detailedPi] = await Promise.all([
          projectsService.loadByPiPeriod(piPeriod.id),
          piService.getById(piPeriod.id),
        ]);
        const scoresData = await piService.getProjectScoresForFrameworks(
          piPeriod.id,
          (detailedPi.scoringFrameworks ?? []).map((framework) => framework.id),
        );

        const targetAchievementByProjectId = new Map(
          scoresData.projectScores.map((ps) => [ps.project.id, ps.targetAchievement]),
        );

        const internalProjectScores: BonusPeriodProjectScore[] = [];

        for (const project of projectsService.projects()) {
          if (project.type === ProjectType.Internal) {
            internalProjectScores.push({
              id: project.id,
              name: project.name,
              targetAchievement: targetAchievementByProjectId.get(project.id) ?? 0,
            });
          }
        }

        patchState(store, { clientProjectScores, internalProjectScores });
      } finally {
        patchState(store, { detailLoading: false });
      }
    };

    const loadCapHistory = async (bonusPeriodId: string, page = 1): Promise<void> => {
      patchState(store, { historyLoading: true, capHistoryPage: page });
      try {
        const { data } = await firstValueFrom(
          apollo.query({
            query: CAP_OVERRIDE_HISTORY,
            variables: {
              bonusPeriodId,
              search: store.capHistorySearch() || null,
              input: PAGE_INPUT(page),
            },
            fetchPolicy: 'network-only',
          }),
        );
        if (data) {
          patchState(store, {
            capHistoryItems: data.capOverrideHistory.content,
            capHistoryMeta: data.capOverrideHistory.meta,
          });
        }
      } finally {
        patchState(store, { historyLoading: false });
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
      setPageSize(size: number): void {
        patchState(store, { pageSize: size, clientCurrentPage: 1, internalCurrentPage: 1 });
      },
      setCapHistoryPageSize(bonusPeriodId: string, size: number): void {
        patchState(store, { capHistoryPageSize: size });
        void loadCapHistory(bonusPeriodId, 1);
      },

      async openAddProjectModal(): Promise<void> {
        patchState(store, {
          showAddProjectModal: true,
          selectedProjectIds: store.clientProjectScores().map((p) => p.id),
          projectSearchQuery: '',
          availableProjectsLoading: true,
        });
        try {
          const projects = await projectsService.getAllProjects({
            status: ProjectStatus.IN_PROGRESS,
            type: 'EXTERNAL',
            page: LARGE_PAGE,
          });
          patchState(store, {
            availableClientProjects: projects.filter((p) => p.type === ProjectType.Client),
          });
        } finally {
          patchState(store, { availableProjectsLoading: false });
        }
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

      loadCapHistory,

      setCapHistorySearch(bonusPeriodId: string, search: string): void {
        patchState(store, { capHistorySearch: search });
        void loadCapHistory(bonusPeriodId, 1);
      },

      async confirmAddProjects(): Promise<void> {
        const status = store.detailedBonusPeriod()?.status;
        if (status === 'FINALIZED' || status === 'CLOSED') {
          toast.error('Not available for a finalized or closed Utilization Period.');
          patchState(store, { showAddProjectModal: false, selectedProjectIds: [] });
          return;
        }

        const bonusPeriodId = store.bonusPeriodId();
        const assignedIds = new Set(store.clientProjectScores().map((p) => p.id));
        const newIds = store.selectedProjectIds().filter((id) => !assignedIds.has(id));

        const availableIds = new Set(store.availableClientProjects().map((p) => p.id));
        const assignableIds = newIds.filter((id) => availableIds.has(id));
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
