import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import {
  AssignmentNotFoundError,
  ProjectsService,
} from '@core/services/resources/projects.service';
import { EmployeesService } from '@core/services/resources/employees.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ProjectDetailState, ProjectDetailTab } from '@core/types/store.types';
import { ProjectDetailRow, ProjectFrameworkHistoryRow } from '@core/types/project.types';
import { buildFrameworkHistory } from '@helpers/framework-history.utils';
import { buildPageNumbers, MIN_ITEMS_TO_PAGINATE, PAGE_SIZE } from '@helpers/pagination.utils';

export const ProjectDetailStore = signalStore(
  withState<ProjectDetailState>({
    projectId: null,
    activeTab: 'programIncrement',
    stakeholdersModalOpen: false,
    currentPage: 1,
    pageSize: PAGE_SIZE,
    employeesOnboardCount: 0,
    viewingFrameworkId: null,
    selectedAssignmentId: null,
    assignmentScoresStatus: 'idle',
    assignmentScores: null,
    frameworkAssignments: [],
    replacedFrameworkScores: [],
  }),
  withComputed((store) => {
    const projectsService = inject(ProjectsService);
    const stakeholdersService = inject(StakeholdersService);
    const frameworksService = inject(ScoringFrameworksService);

    return {
      project: computed(() => projectsService.projects().find((p) => p.id === store.projectId())),
      loading: computed(() => projectsService.loading() || projectsService.piHistoryLoading()),
      /** The project's PIs, with a row for every scoring framework it was assigned in each. */
      piHistory: computed(() =>
        buildFrameworkHistory(
          projectsService.piHistory(),
          store.frameworkAssignments(),
          (id) =>
            frameworksService.frameworks().find((f) => f.id === id)?.name ?? 'Unknown framework',
          store.replacedFrameworkScores(),
        ),
      ),
      piHistoryLoading: computed(() => projectsService.piHistoryLoading()),
      /** The framework the project is scored with in its ongoing PI, if it has one. */
      activeFramework: computed(() => projectsService.activeFramework()),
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
    /** The history row whose card is open. */
    selectedAssignment: computed(
      () => store.piHistory().find((row) => row.id === store.selectedAssignmentId()) ?? null,
    ),
  })),
  withComputed((store) => {
    const activeTableItems = computed<readonly ProjectDetailRow[]>(() =>
      store.activeTab() === 'programIncrement' ? store.piHistory() : store.stakeholders(),
    );
    const activeTableTotalPages = computed(() =>
      Math.max(1, Math.ceil(activeTableItems().length / store.pageSize())),
    );
    const activeTablePaginatedItems = computed(() => {
      const start = (store.currentPage() - 1) * store.pageSize();
      return activeTableItems().slice(start, start + store.pageSize());
    });
    const activeTablePageRangeEnd = computed(() =>
      Math.min(store.currentPage() * store.pageSize(), activeTableItems().length),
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
    let latestAssignmentRequest = 0;

    return {
      async load(projectId: string): Promise<void> {
        patchState(store, { projectId });
        const [, , employeesOnboardCount, frameworkAssignments] = await Promise.all([
          projectsService.loadProjectDetail(projectId),
          stakeholdersService.stakeholders().length === 0
            ? stakeholdersService.load()
            : Promise.resolve(),
          employeesService.getActiveAssignmentEmployeeCount(projectId),
          projectsService.getFrameworkAssignments(projectId),
        ]);
        const replacedFrameworkScores = await projectsService.getReplacedFrameworkScores(
          projectId,
          projectsService.piHistory().map((pi) => pi.id),
        );
        patchState(store, { employeesOnboardCount, frameworkAssignments, replacedFrameworkScores });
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
      /**
       * Opens the card of a history row and loads its scores. The frameworks replaced in the row's
       * PI come with the row, so only the row's own scores are requested. An answer that arrives
       * after another row was opened, or the card closed, is dropped.
       */
      async openAssignment(row: ProjectFrameworkHistoryRow): Promise<void> {
        const request = ++latestAssignmentRequest;
        const projectId = store.projectId();
        const { frameworkId } = row;
        patchState(store, {
          selectedAssignmentId: row.id,
          assignmentScores: null,
          assignmentScoresStatus: 'idle',
        });
        if (frameworkId === null || projectId === null) return;
        patchState(store, { assignmentScoresStatus: 'loading' });
        try {
          const scores = await projectsService.getAssignmentScores(
            projectId,
            row.piId,
            frameworkId,
          );
          if (request !== latestAssignmentRequest) return;
          patchState(store, { assignmentScores: scores, assignmentScoresStatus: 'loaded' });
        } catch (error) {
          if (request !== latestAssignmentRequest) return;
          patchState(store, {
            assignmentScoresStatus:
              error instanceof AssignmentNotFoundError ? 'not-found' : 'error',
          });
        }
      },
      closeAssignment(): void {
        latestAssignmentRequest++;
        patchState(store, {
          selectedAssignmentId: null,
          assignmentScores: null,
          assignmentScoresStatus: 'idle',
        });
      },
      openFrameworkModal(): void {
        const framework = store.activeFramework();
        if (framework) patchState(store, { viewingFrameworkId: framework.id });
      },
      closeFrameworkModal(): void {
        patchState(store, { viewingFrameworkId: null });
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
      setPageSize(size: number): void {
        patchState(store, { pageSize: size, currentPage: 1 });
      },
    };
  }),
);
