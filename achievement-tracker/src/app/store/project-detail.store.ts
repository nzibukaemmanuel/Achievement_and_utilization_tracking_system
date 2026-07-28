import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ProjectsService } from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ProjectDetailState, ProjectDetailTab } from '@core/types/store.types';
import { ProjectDetailRow } from '@core/types/project.types';
import { buildPageNumbers, MIN_ITEMS_TO_PAGINATE, PAGE_SIZE } from '@helpers/pagination.utils';

export const ProjectDetailStore = signalStore(
  withState<ProjectDetailState>({
    projectId: null,
    activeTab: 'programIncrement',
    stakeholdersModalOpen: false,
    currentPage: 1,
  }),
  withComputed((store) => {
    const projectsService = inject(ProjectsService);
    const employeesService = inject(EmployeesService);
    const stakeholdersService = inject(StakeholdersService);

    return {
      project: computed(() => projectsService.projects().find((p) => p.id === store.projectId())),
      loading: computed(
        () =>
          projectsService.loading() ||
          projectsService.piHistoryLoading() ||
          employeesService.loading(),
      ),
      piHistory: computed(() => projectsService.piHistory()),
      piHistoryLoading: computed(() => projectsService.piHistoryLoading()),
      employeesOnboardCount: computed(
        () =>
          new Set(
            employeesService
              .assignments()
              .filter((a) => a.project.id === store.projectId() && a.status === 'ACTIVE')
              .map((a) => a.employee.id),
          ).size,
      ),
      allStakeholders: computed(() => stakeholdersService.stakeholders()),
      stakeholders: computed(() =>
        stakeholdersService
          .stakeholders()
          .filter((s) => s.projectIds.includes(store.projectId() ?? '')),
      ),
    };
  }),
  withComputed((store) => ({
    attachedStakeholderIds: computed(() => new Set(store.stakeholders().map((s) => s.id))),
  })),
  withComputed((store) => {
    const activeTableItems = computed<readonly ProjectDetailRow[]>(() =>
      store.activeTab() === 'programIncrement' ? store.piHistory() : store.stakeholders(),
    );
    const activeTableTotalPages = computed(() =>
      Math.max(1, Math.ceil(activeTableItems().length / PAGE_SIZE)),
    );
    const activeTablePaginatedItems = computed(() => {
      const start = (store.currentPage() - 1) * PAGE_SIZE;
      return activeTableItems().slice(start, start + PAGE_SIZE);
    });
    const activeTablePageRangeEnd = computed(() =>
      Math.min(store.currentPage() * PAGE_SIZE, activeTableItems().length),
    );
    const activeTablePageNumbers = computed(() =>
      buildPageNumbers(activeTableTotalPages(), store.currentPage()),
    );

    const activeTableTotalItems = computed(() => activeTableItems().length);

    return {
      activeTableTotalItems,
      activeTableTotalPages,
      activeTablePaginatedItems,
      activeTablePageRangeEnd,
      activeTablePageNumbers,
      showPagination: computed(() => activeTableTotalItems() > MIN_ITEMS_TO_PAGINATE),
    };
  }),
  withMethods((store) => {
    const projectsService = inject(ProjectsService);
    const employeesService = inject(EmployeesService);
    const stakeholdersService = inject(StakeholdersService);

    return {
      async load(projectId: string): Promise<void> {
        patchState(store, { projectId });
        await Promise.all([
          projectsService.ensureProjectsLoaded(),
          projectsService.loadPiHistory(projectId),
          employeesService.load(),
          stakeholdersService.stakeholders().length === 0
            ? stakeholdersService.load()
            : Promise.resolve(),
        ]);
      },
      setActiveTab(tab: ProjectDetailTab): void {
        patchState(store, { activeTab: tab, currentPage: 1 });
      },
      openStakeholdersModal(): void {
        patchState(store, { stakeholdersModalOpen: true });
      },
      closeStakeholdersModal(): void {
        patchState(store, { stakeholdersModalOpen: false });
      },
      async applyStakeholders(ids: Set<string>): Promise<void> {
        const projectId = store.projectId();
        if (!projectId) return;
        const currentIds = store.attachedStakeholderIds();
        const toAttach = [...ids].filter((id) => !currentIds.has(id));
        const toDetach = [...currentIds].filter((id) => !ids.has(id));
        await Promise.all([
          ...toAttach.map((id) => stakeholdersService.attachToProjects(id, [projectId])),
          ...toDetach.map((id) => stakeholdersService.detachFromProjects(id, [projectId])),
        ]);
        patchState(store, { stakeholdersModalOpen: false, currentPage: 1 });
      },
      goToPage(page: number): void {
        patchState(store, { currentPage: page });
      },
      nextPage(): void {
        patchState(store, (s) => ({
          currentPage: Math.min(s.currentPage + 1, store.activeTableTotalPages()),
        }));
      },
      prevPage(): void {
        patchState(store, (s) => ({ currentPage: Math.max(s.currentPage - 1, 1) }));
      },
    };
  }),
);
