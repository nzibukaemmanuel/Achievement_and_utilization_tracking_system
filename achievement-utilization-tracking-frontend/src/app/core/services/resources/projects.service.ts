import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { CombinedGraphQLErrors } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import {
  GET_PROJECTS,
  GET_PROJECT_DETAIL,
  GET_PROJECT_FRAMEWORK_HISTORY,
  GET_PROJECT_FRAMEWORK_ASSIGNMENT_DETAILS,
  GET_FRAMEWORK_SCORE_HISTORY,
} from '@graphql/queries/resource.queries';
import { SYNC_RESOURCES } from '@graphql/mutations/resource.mutations';
import type {
  GetProjectsResponse,
  GetProjectDetailResponse,
  SyncResourcesResponse,
  ProjectPageInput,
  GetProjectFrameworkHistoryResponse,
  GetProjectFrameworkHistoryVars,
  GetProjectFrameworkAssignmentDetailsResponse,
  GetProjectFrameworkAssignmentDetailsVars,
  GetFrameworkScoreHistoryResponse,
  GetFrameworkScoreHistoryVars,
} from '@core/types/resource.types';
import { buildPageNumbers, MAX_PAGE_SIZE, PAGE_SIZE } from '@helpers/pagination.utils';
import type { PageMeta } from '@core/types/gql-page.types';
import {
  Project,
  ProjectAssignmentScores,
  ProjectFrameworkAssignmentEvent,
  ProjectFrameworkScoreSnapshot,
  ProjectPiHistoryItem,
} from '@core/types/project.types';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

/** The backend has no such assignment: the project is not in the PI, or the framework is not in its pool. */
export class AssignmentNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssignmentNotFoundError';
  }
}
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable()
export class ProjectsService {
  public readonly projects: Signal<readonly Project[]>;
  public readonly loading: Signal<boolean>;
  public readonly syncing: Signal<boolean>;
  public readonly piHistory: Signal<readonly ProjectPiHistoryItem[]>;
  public readonly piHistoryLoading: Signal<boolean>;
  /** The framework scoring the loaded project in its ongoing PI, if any. */
  public readonly activeFramework: Signal<{ id: string; name: string } | null>;

  public readonly searchQuery = signal('');
  public readonly typeFilter = signal('');
  public readonly dateFromFilter = signal<Date | null>(null);
  public readonly dateToFilter = signal<Date | null>(null);
  public readonly selectedProject = signal<Project | null>(null);

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableRows = signal<readonly Project[]>([]);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  public readonly linkProjectsCurrentPage = signal(1);
  public readonly linkProjectsPageSize = signal(PAGE_SIZE);
  public readonly linkProjectsTableRows = signal<readonly Project[]>([]);
  public readonly linkProjectsTableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly linkProjectsTableLoading = signal(false);

  public readonly filteredProjects = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const from = this._toIsoDate(this.dateFromFilter());
    const to = this._toIsoDate(this.dateToFilter());
    if (!q) return this.tableRows().filter((p) => this._matchesFilters(p, q, from, to));
    const start = (this.currentPage() - 1) * this.pageSize();
    return this._searchResults()
      .filter((p) => this._matchesFilters(p, q, from, to))
      .slice(start, start + this.pageSize());
  });

  public readonly totalElements = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.tableMeta().totalElements;
    const from = this._toIsoDate(this.dateFromFilter());
    const to = this._toIsoDate(this.dateToFilter());
    return this._searchResults().filter((p) => this._matchesFilters(p, q, from, to)).length;
  });

  public readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalElements() / this.pageSize())),
  );
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.totalElements()),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  public readonly linkProjectsTotalPages = computed(() =>
    Math.max(1, this.linkProjectsTableMeta().totalPages),
  );
  public readonly linkProjectsPageRangeEnd = computed(() =>
    Math.min(
      this.linkProjectsCurrentPage() * this.linkProjectsPageSize(),
      this.linkProjectsTableMeta().totalElements,
    ),
  );
  public readonly linkProjectsPageNumbers = computed(() =>
    buildPageNumbers(this.linkProjectsTotalPages(), this.linkProjectsCurrentPage()),
  );

  private readonly _tableSource = signal<readonly Project[]>([]);
  private readonly _projects = signal<readonly Project[]>([]);
  private readonly _searchResults = signal<readonly Project[]>([]);
  private readonly _loading = signal(false);
  private readonly _syncing = signal(false);
  private readonly _piHistory = signal<readonly ProjectPiHistoryItem[]>([]);
  private readonly _piHistoryLoading = signal(false);
  private readonly _activeFramework = signal<{ id: string; name: string } | null>(null);

  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  constructor() {
    this.projects = this._projects.asReadonly();
    this.loading = this._loading.asReadonly();
    this.syncing = this._syncing.asReadonly();
    this.piHistory = this._piHistory.asReadonly();
    this.piHistoryLoading = this._piHistoryLoading.asReadonly();
    this.activeFramework = this._activeFramework.asReadonly();
  }

  public async load(type?: string): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(type ? { type: type.toUpperCase() } : {}),
            },
          },
        }),
      );
      if (!result.data) return;
      this._projects.set(result.data.projects.content.map((p) => this.mapProject(p)));
    } finally {
      this._loading.set(false);
    }
  }

  public async loadSearchResults(): Promise<void> {
    if (!this.searchQuery().trim()) {
      this._searchResults.set([]);
      return;
    }
    this.tableLoading.set(true);
    try {
      const type = this.typeFilter();
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...(type ? { type: type.toUpperCase() } : {}),
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._searchResults.set(
        this._sortStably(result.data.projects.content.map((p) => this.mapProject(p))),
      );
    } finally {
      this.tableLoading.set(false);
    }
  }

  /**
   * Reloads the table. The backend orders pages by last update, so an edited project would hop to
   * the first page; every page is fetched and ordered by name here so rows keep their place.
   */
  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const type = this.typeFilter();
      const fetchPage = async (page: number) => {
        const result = await firstValueFrom(
          this._apollo.query<GetProjectsResponse>({
            query: GET_PROJECTS,
            variables: {
              input: {
                page: { page, pageSize: MAX_PAGE_SIZE },
                ...(type ? { type: type.toUpperCase() } : {}),
              },
            },
            fetchPolicy: 'network-only',
          }),
        );
        return result.data?.projects;
      };
      const first = await fetchPage(0);
      if (!first) return;
      const rest = await Promise.all(
        Array.from({ length: Math.max((first.meta?.totalPages ?? 1) - 1, 0) }, (_, i) =>
          fetchPage(i + 1),
        ),
      );
      const all = [first, ...rest].flatMap((page) => page?.content ?? []);
      this._tableSource.set(this._sortStably(all.map((p) => this.mapProject(p))));
      this._applyTablePage();
    } finally {
      this.tableLoading.set(false);
    }
  }

  /** Shows the current page of the loaded, stably ordered projects. */
  private _applyTablePage(): void {
    const all = this._tableSource();
    const size = this.pageSize();
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(this.currentPage(), totalPages);
    if (page !== this.currentPage()) this.currentPage.set(page);
    this.tableRows.set(all.slice((page - 1) * size, page * size));
    this.tableMeta.set({ totalElements: all.length, totalPages, currentPage: page - 1 });
  }

  private _sortStably(projects: Project[]): Project[] {
    return [...projects].sort(
      (a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
        a.id.localeCompare(b.id),
    );
  }

  public async loadLinkProjectsPage(type?: string): Promise<void> {
    this.linkProjectsTableLoading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: {
                page: this.linkProjectsCurrentPage() - 1,
                pageSize: this.linkProjectsPageSize(),
              },
              ...(type ? { type: type.toUpperCase() } : {}),
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this.linkProjectsTableRows.set(result.data.projects.content.map((p) => this.mapProject(p)));
      this.linkProjectsTableMeta.set(result.data.projects.meta ?? EMPTY_PAGE_META);
    } finally {
      this.linkProjectsTableLoading.set(false);
    }
  }

  public goToLinkProjectsPage(page: number, type?: string): void {
    this.linkProjectsCurrentPage.set(page);
    void this.loadLinkProjectsPage(type);
  }

  public nextLinkProjectsPage(type?: string): void {
    const next = Math.min(this.linkProjectsCurrentPage() + 1, this.linkProjectsTotalPages());
    if (next === this.linkProjectsCurrentPage()) return;
    this.linkProjectsCurrentPage.set(next);
    void this.loadLinkProjectsPage(type);
  }

  public prevLinkProjectsPage(type?: string): void {
    const prev = Math.max(this.linkProjectsCurrentPage() - 1, 1);
    if (prev === this.linkProjectsCurrentPage()) return;
    this.linkProjectsCurrentPage.set(prev);
    void this.loadLinkProjectsPage(type);
  }

  public setLinkProjectsPageSize(size: number, type?: string): void {
    this.linkProjectsPageSize.set(size);
    this.linkProjectsCurrentPage.set(1);
    void this.loadLinkProjectsPage(type);
  }

  public async loadByPiPeriod(piPeriodId: string): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              filter: { periodId: piPeriodId },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._projects.set(result.data.projects.content.map((p) => this.mapProject(p)));
    } finally {
      this._loading.set(false);
    }
  }

  public async loadProjectDetail(projectId: string): Promise<void> {
    this._loading.set(true);
    this._piHistoryLoading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectDetailResponse, { id: string }>({
          query: GET_PROJECT_DETAIL,
          variables: { id: projectId },
          fetchPolicy: 'network-only',
        }),
      );
      const project = result.data?.project;
      if (!project) return;
      const mapped = this.mapProject(project);
      this._projects.update((projects) => {
        const index = projects.findIndex((p) => p.id === mapped.id);
        if (index === -1) return [...projects, mapped];
        return projects.map((p) => (p.id === mapped.id ? mapped : p));
      });
      this._piHistory.set(
        project.piPeriods.map((period) => ({
          id: period.id,
          code: period.code,
          status: String(period.status),
        })),
      );
      const ongoing = project.piPeriods.find((period) => String(period.status) === 'ONGOING');
      this._activeFramework.set(
        ongoing ? await this.loadFrameworkInPi(projectId, ongoing.id) : null,
      );
    } finally {
      this._loading.set(false);
      this._piHistoryLoading.set(false);
    }
  }

  /**
   * Every scoring framework assignment made to the project, newest first, as the backend's
   * assignment history lists them. When it cannot be read, for instance for a role that may not
   * view it, the result is empty.
   */
  public async getFrameworkAssignments(
    projectId: string,
  ): Promise<ProjectFrameworkAssignmentEvent[]> {
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetProjectFrameworkHistoryResponse, GetProjectFrameworkHistoryVars>({
          query: GET_PROJECT_FRAMEWORK_HISTORY,
          variables: { projectId, page: LARGE_PAGE },
          fetchPolicy: 'network-only',
        }),
      );
      return (data?.projectScoringFrameworkHistory.content ?? []).map((row) => ({
        id: row.id,
        piPeriodId: row.piPeriod.id,
        frameworkId: row.scoringFramework.id,
        assignedBy: row.assignedBy?.fullName ?? 'System',
        assignedAt: row.assignedAt,
        endedAt: row.endedAt,
        isCurrent: row.isCurrent,
      }));
    } catch {
      return [];
    }
  }

  /**
   * The frameworks that were replaced for the project in the given PIs, each with the scores it had
   * at that moment, newest first. A PI that cannot be read, for instance for a role that may not
   * view it, contributes nothing.
   */
  public async getReplacedFrameworkScores(
    projectId: string,
    piIds: readonly string[],
  ): Promise<ProjectFrameworkScoreSnapshot[]> {
    const perPi = await Promise.all(
      piIds.map(async (piPeriodId) => {
        try {
          const { data } = await firstValueFrom(
            this._apollo.query<GetFrameworkScoreHistoryResponse, GetFrameworkScoreHistoryVars>({
              query: GET_FRAMEWORK_SCORE_HISTORY,
              variables: { piPeriodId, projectId },
              fetchPolicy: 'network-only',
            }),
          );
          return (data?.frameworkScoreHistory ?? []).map(
            (row): ProjectFrameworkScoreSnapshot => ({
              id: row.id,
              piPeriodId,
              frameworkId: row.scoringFrameworkId,
              frameworkName: row.scoringFrameworkName,
              replacedAt: row.replacedAt,
              scores: {
                metrics: row.metricScores.map((metric) => ({
                  id: metric.id,
                  name: metric.name,
                  weight: metric.weight,
                  achievedScore: metric.achievedScore,
                })),
                targetAchievement: row.taScore,
                targetComputedAt: row.computedAt,
              },
            }),
          );
        } catch {
          return [];
        }
      }),
    );
    return perPi.flat().sort((a, b) => b.replacedAt.localeCompare(a.replacedAt));
  }

  /**
   * The metrics of a framework with the weight of each and the score the project achieved on it in
   * the PI, then the project's Target Achievement, from the backend's assignment details. For a
   * framework replaced in the PI these are the scores it had when it was replaced. Rejects
   * when the query fails, so the caller can tell an empty result from an unreadable one; an
   * assignment the backend does not know rejects with an AssignmentNotFoundError.
   */
  public async getAssignmentScores(
    projectId: string,
    piId: string,
    frameworkId: string,
  ): Promise<ProjectAssignmentScores> {
    const { data } = await firstValueFrom(
      this._apollo.query<
        GetProjectFrameworkAssignmentDetailsResponse,
        GetProjectFrameworkAssignmentDetailsVars
      >({
        query: GET_PROJECT_FRAMEWORK_ASSIGNMENT_DETAILS,
        variables: { projectId, piPeriodId: piId, frameworkId },
        fetchPolicy: 'network-only',
        // The card says so itself, so the global handler need not toast it as well.
        context: { silentNotFound: true },
      }),
    ).catch((error: unknown) => {
      if (
        CombinedGraphQLErrors.is(error) &&
        error.errors[0]?.extensions?.['classification'] === 'NOT_FOUND'
      ) {
        throw new AssignmentNotFoundError(error.errors[0].message);
      }
      throw error;
    });
    const details = data?.projectFrameworkAssignmentDetails;
    return {
      metrics: (details?.metrics ?? []).map((metric) => ({
        id: metric.id,
        name: metric.name,
        weight: metric.weight,
        achievedScore: metric.achievedScore,
      })),
      targetAchievement: details?.targetAchievement?.taScore ?? null,
      targetComputedAt: details?.targetAchievement?.computedAt ?? null,
    };
  }

  /** The framework scoring the project in the PI, or null when it has none or cannot be read. */
  private async loadFrameworkInPi(
    projectId: string,
    piId: string,
  ): Promise<{ id: string; name: string } | null> {
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: { input: { page: LARGE_PAGE, filter: { projectId, periodId: piId } } },
          fetchPolicy: 'network-only',
        }),
      );
      return result.data?.projects.content.find((p) => p.id === projectId)?.framework ?? null;
    } catch {
      return null;
    }
  }

  public async getAllProjects(input?: ProjectPageInput): Promise<Project[]> {
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: input ?? {
              page: LARGE_PAGE,
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return [];
      return result.data.projects.content.map((p) => this.mapProject(p));
    } catch {
      return [];
    }
  }

  public async syncResources(): Promise<void> {
    if (this._syncing()) return;
    this._syncing.set(true);
    this._loading.set(true);
    try {
      await firstValueFrom(
        this._apollo.mutate<SyncResourcesResponse>({
          mutation: SYNC_RESOURCES,
        }),
      );
      await Promise.all([this.load(), this.loadTablePage()]);
      this._toast.success('Resources synced successfully.');
    } finally {
      this._syncing.set(false);
      this._loading.set(false);
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    void this.loadSearchResults();
  }

  public onTypeFilter(value: string): void {
    this.typeFilter.set(value);
    this.currentPage.set(1);
    void this.loadTablePage();
    if (this.searchQuery().trim()) void this.loadSearchResults();
  }

  public onDateFromFilter(date: Date | null): void {
    this.dateFromFilter.set(date);
  }

  public onDateToFilter(date: Date | null): void {
    this.dateToFilter.set(date);
  }

  public goToPage(page: number): void {
    this.currentPage.set(page);
    this._applyTablePage();
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    this._applyTablePage();
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    this._applyTablePage();
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this._applyTablePage();
  }

  public openProjectDetail(project: Project): void {
    this.selectedProject.set(project);
  }

  public closeProjectDetail(): void {
    this.selectedProject.set(null);
  }

  private _matchesFilters(p: Project, q: string, from: string | null, to: string | null): boolean {
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (from && (!p.startDate || p.startDate < from)) return false;
    if (to && (!p.endDate || p.endDate > to)) return false;
    return true;
  }

  private _toIsoDate(d: Date | null): string | null {
    if (!d) return null;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private mapProject(p: Project): Project {
    const mappedType = p.type?.toUpperCase() === 'EXTERNAL' ? 'External' : 'Internal';
    return {
      id: p.id,
      name: p.name,
      clientName: p.clientName ?? undefined,
      type: mappedType,
      status: p.status === 'Active' || p.status === 'ACTIVE' ? 'Active' : 'Inactive',
      startDate: p.startDate ?? undefined,
      endDate: p.endDate ?? undefined,
      framework: p.framework ?? null,
    };
  }
}
