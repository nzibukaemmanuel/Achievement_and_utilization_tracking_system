import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { GET_PROJECTS, GET_PROJECT_DETAIL } from '@graphql/queries/resource.queries';
import {
  UPDATE_PROJECT_BONUS_ELIGIBILITY,
  SYNC_RESOURCES,
} from '@graphql/mutations/resource.mutations';
import type {
  GetProjectsResponse,
  GetProjectDetailResponse,
  UpdateProjectBonusEligibilityResponse,
  UpdateProjectBonusEligibilityVars,
  SyncResourcesResponse,
  ProjectPageInput,
} from '@core/types/resource.types';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { PageMeta } from '@core/types/gql-page.types';
import { BonusEligibility, Project, ProjectPiHistoryItem } from '@core/types/project.types';
import {
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
} from '@core/data/resource.data';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable()
export class ProjectsService {
  public readonly projects: Signal<readonly Project[]>;
  public readonly loading: Signal<boolean>;
  public readonly piHistory: Signal<readonly ProjectPiHistoryItem[]>;
  public readonly piHistoryLoading: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly typeFilter = signal('');
  public readonly dateFromFilter = signal<Date | null>(null);
  public readonly dateToFilter = signal<Date | null>(null);
  public readonly openMenuProjectId = signal<string | null>(null);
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

  private readonly _projects = signal<readonly Project[]>([]);
  private readonly _searchResults = signal<readonly Project[]>([]);
  private readonly _loading = signal(false);
  private readonly _piHistory = signal<readonly ProjectPiHistoryItem[]>([]);
  private readonly _piHistoryLoading = signal(false);

  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  constructor() {
    this.projects = this._projects.asReadonly();
    this.loading = this._loading.asReadonly();
    this.piHistory = this._piHistory.asReadonly();
    this.piHistoryLoading = this._piHistoryLoading.asReadonly();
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
      this._searchResults.set(result.data.projects.content.map((p) => this.mapProject(p)));
    } finally {
      this.tableLoading.set(false);
    }
  }

  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const type = this.typeFilter();
      const result = await firstValueFrom(
        this._apollo.query<GetProjectsResponse>({
          query: GET_PROJECTS,
          variables: {
            input: {
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
              ...(type ? { type: type.toUpperCase() } : {}),
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this.tableRows.set(result.data.projects.content.map((p) => this.mapProject(p)));
      this.tableMeta.set(result.data.projects.meta ?? EMPTY_PAGE_META);
    } finally {
      this.tableLoading.set(false);
    }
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
    } finally {
      this._loading.set(false);
      this._piHistoryLoading.set(false);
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

  public async updateBonusEligibility(
    projectId: string,
    eligibility: BonusEligibility,
  ): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdateProjectBonusEligibilityResponse, UpdateProjectBonusEligibilityVars>(
        {
          mutation: UPDATE_PROJECT_BONUS_ELIGIBILITY,
          variables: {
            id: projectId,
            bonusEligibility: BONUS_ELIGIBILITY_TO_BACKEND[eligibility],
          },
        },
      ),
    );
    if (result.data?.updateProjectBonusEligibility) {
      const updated = result.data.updateProjectBonusEligibility;
      const mapped = BONUS_ELIGIBILITY_FROM_BACKEND[updated.bonusEligibility ?? ''] ?? eligibility;
      this._projects.update((projects) =>
        projects.map((p) => (p.id === updated.id ? { ...p, bonusEligibility: mapped } : p)),
      );
      this.tableRows.update((rows) =>
        rows.map((p) => (p.id === updated.id ? { ...p, bonusEligibility: mapped } : p)),
      );
      this._toast.success(`Bonus eligibility updated successfully to ${eligibility}.`);
    }
  }

  public async syncResources(): Promise<void> {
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
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    if (!this.searchQuery().trim()) void this.loadTablePage();
  }

  public openProjectDetail(project: Project): void {
    this.selectedProject.set(project);
  }

  public closeProjectDetail(): void {
    this.selectedProject.set(null);
  }

  public toggleBonusMenu(projectId: string): void {
    this.openMenuProjectId.update((id) => (id === projectId ? null : projectId));
  }

  public selectBonusEligibility(projectId: string, eligibility: BonusEligibility): void {
    const project = this._projects().find((p) => p.id === projectId);
    if (project?.type === 'Internal' && eligibility !== 'Internal Approved') return;
    void this.updateBonusEligibility(projectId, eligibility);
    this.openMenuProjectId.set(null);
  }

  public closeBonusMenu(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-bonus-menu]')) {
      this.openMenuProjectId.set(null);
    }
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
      bonusEligibility: BONUS_ELIGIBILITY_FROM_BACKEND[p.bonusEligibility ?? ''] ?? '-',
      status: p.status === 'Active' || p.status === 'ACTIVE' ? 'Active' : 'Inactive',
      startDate: p.startDate ?? undefined,
      endDate: p.endDate ?? undefined,
    };
  }
}
