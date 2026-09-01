import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { PageMeta } from '@core/types/gql-page.types';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };
import type { FilterOption } from '@core/types/filter-option.types';
import type {
  SonarProject,
  GqlSonarProject,
  GetSonarProjectsResponse,
  LinkSonarProjectResponse,
  LinkSonarProjectVars,
  UnlinkSonarProjectResponse,
  UnlinkSonarProjectVars,
  TriggerSonarProjectSyncResponse,
} from '@core/types/sonar-project.types';
import {
  LINK_SONAR_PROJECT,
  UNLINK_SONAR_PROJECT,
  TRIGGER_SONAR_PROJECT_SYNC,
} from '@graphql/mutations/sonar-project.mutations';
import { GET_SONAR_PROJECTS } from '@graphql/queries/sonar-project.queries';
import { formatDate } from '@angular/common';

@Injectable()
export class SonarProjectsService {
  public readonly loading: Signal<boolean>;
  public readonly loadingInitial: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly projectFilter = signal('');
  public readonly linkedFilter = signal('');
  public readonly lastSyncedDate = signal('');

  public readonly isLinking = signal(false);
  public readonly selectedSonarProjectIds = signal<string[]>([]);
  public readonly selectedLinkProjectId = signal<string | null>(null);
  public readonly linkProjectSearch = signal('');
  public readonly linkProjectTypeFilter = signal('');

  public readonly pendingLinkProjectId = signal<string | null>(null);
  public readonly pendingLinkProjectName = signal<string | null>(null);
  public readonly pendingReturnUrl = signal<string | null>(null);

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);

  public readonly totalPages = computed(() => Math.max(1, this.tableMeta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.tableMeta().totalElements),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  public readonly linkedProjectOptions = computed((): FilterOption[] => {
    const seen = new Set<string>();
    const options: FilterOption[] = [{ value: '', label: 'All projects' }];
    for (const sp of this._allSonarProjects()) {
      if (sp.linkedProjectId && sp.linkedProjectName && !seen.has(sp.linkedProjectId)) {
        seen.add(sp.linkedProjectId);
        options.push({ value: sp.linkedProjectId, label: sp.linkedProjectName });
      }
    }
    return options;
  });

  public readonly tableRows: Signal<readonly SonarProject[]>;

  private readonly _sonarProjects = signal<readonly SonarProject[]>([]);
  private readonly _allSonarProjects = signal<readonly SonarProject[]>([]);
  private readonly _loading = signal(false);
  private readonly _loadingInitial = signal(false);
  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  constructor() {
    this.loading = this._loading.asReadonly();
    this.loadingInitial = this._loadingInitial.asReadonly();
    this.tableRows = this._sonarProjects.asReadonly();
  }

  public async load(): Promise<void> {
    this._loadingInitial.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetSonarProjectsResponse>({
          query: GET_SONAR_PROJECTS,
          variables: { input: { page: LARGE_PAGE } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      const projects = result.data.sonarProjects.content.map(this.mapSonarProject);
      this._allSonarProjects.set(projects);
      const latest = result.data.sonarProjects.content[0]?.lastSyncedAt ?? '';
      this.lastSyncedDate.set(latest ? formatDate(latest, 'd MMM y', 'en-GB') : '');
    } catch {
      this._toast.error('Failed to load Sonar projects.');
    } finally {
      this._loadingInitial.set(false);
    }
    await this.fetchFiltered();
  }

  public async sync(): Promise<void> {
    this._loading.set(true);
    try {
      await firstValueFrom(
        this._apollo.mutate<TriggerSonarProjectSyncResponse, Record<string, never>>({
          mutation: TRIGGER_SONAR_PROJECT_SYNC,
        }),
      );
      await this.load();
      this._toast.success('Sonar Projects synced successfully.');
    } catch {
      this._toast.error('Failed to sync Sonar projects.');
    } finally {
      this._loading.set(false);
    }
  }

  public async fetchLinkedByProject(projectId: string): Promise<SonarProject[]> {
    const result = await firstValueFrom(
      this._apollo.query<GetSonarProjectsResponse>({
        query: GET_SONAR_PROJECTS,
        variables: { input: { projectId, linked: true, page: { page: 0, pageSize: 100 } } },
        fetchPolicy: 'network-only',
      }),
    );
    return (result.data?.sonarProjects?.content ?? []) as unknown as SonarProject[];
  }

  public async linkProject(sonarProjectIds: string[], projectId: string): Promise<void> {
    try {
      const result = await firstValueFrom(
        this._apollo.mutate<LinkSonarProjectResponse, LinkSonarProjectVars>({
          mutation: LINK_SONAR_PROJECT,
          variables: { sonarProjectIds, projectId },
        }),
      );
      if (result.data?.linkSonarProject) {
        result.data.linkSonarProject.forEach((sp) => this.updateInList(sp));
        this._toast.success('Project linked successfully.');
      }
    } catch {
      this._toast.error('Failed to link project.');
    }
  }

  public async unlinkProject(sonarProjectId: string): Promise<void> {
    try {
      const result = await firstValueFrom(
        this._apollo.mutate<UnlinkSonarProjectResponse, UnlinkSonarProjectVars>({
          mutation: UNLINK_SONAR_PROJECT,
          variables: { sonarProjectId },
        }),
      );
      if (result.data?.unlinkSonarProject) {
        this.updateInList(result.data.unlinkSonarProject);
      }
    } catch {
      this._toast.error('Failed to unlink project.');
    }
  }

  public startLinking(): void {
    if (this.pendingLinkProjectId()) {
      this.selectedLinkProjectId.set(this.pendingLinkProjectId());
      void this.confirmLinking();
      return;
    }
    this.isLinking.set(true);
    this.selectedLinkProjectId.set(null);
    this.linkProjectSearch.set('');
    this.linkProjectTypeFilter.set('');
  }

  public cancelLinking(): void {
    this.isLinking.set(false);
    this.selectedSonarProjectIds.set([]);
    this.selectedLinkProjectId.set(null);
    this.linkProjectSearch.set('');
    this.linkProjectTypeFilter.set('');
  }

  public async confirmLinking(): Promise<void> {
    const projectId = this.selectedLinkProjectId();
    const sonarProjectIds = this.selectedSonarProjectIds();
    if (!projectId || sonarProjectIds.length === 0) return;
    await this.linkProject(sonarProjectIds, projectId);
    const returnUrl = this.pendingReturnUrl();
    this.clearPendingLink();
    this.cancelLinking();
    if (returnUrl) {
      void this._router.navigateByUrl(returnUrl);
    }
  }

  public dismissPendingLink(): void {
    this.clearPendingLink();
  }

  private clearPendingLink(): void {
    this.pendingLinkProjectId.set(null);
    this.pendingLinkProjectName.set(null);
    this.pendingReturnUrl.set(null);
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
  }

  public onSearchSubmit(value: string): Promise<void> {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  public onProjectFilter(value: string): Promise<void> {
    this.projectFilter.set(value);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  public onLinkedFilter(value: string): Promise<void> {
    this.linkedFilter.set(value);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  public goToPage(page: number): Promise<void> {
    this.currentPage.set(page);
    return this.fetchFiltered();
  }

  public nextPage(): Promise<void> {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return Promise.resolve();
    this.currentPage.set(next);
    return this.fetchFiltered();
  }

  public prevPage(): Promise<void> {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return Promise.resolve();
    this.currentPage.set(prev);
    return this.fetchFiltered();
  }

  public setPageSize(size: number): Promise<void> {
    this.pageSize.set(size);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  private async fetchFiltered(): Promise<void> {
    const name = this.searchQuery() || undefined;
    const projectId = this.projectFilter() || undefined;
    const lf = this.linkedFilter();
    let linked: boolean | undefined;
    if (lf === 'linked') linked = true;
    else if (lf === 'unlinked') linked = false;

    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetSonarProjectsResponse>({
          query: GET_SONAR_PROJECTS,
          variables: {
            input: {
              name,
              projectId,
              linked,
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._sonarProjects.set(result.data.sonarProjects.content.map(this.mapSonarProject));
      this.tableMeta.set(result.data.sonarProjects.meta ?? EMPTY_PAGE_META);
    } catch {
      this._toast.error('Failed to load Sonar projects.');
    } finally {
      this._loading.set(false);
    }
  }

  private mapSonarProject(gql: GqlSonarProject): SonarProject {
    return {
      id: gql.id,
      name: gql.name,
      sonarKey: gql.sonarKey,
      sonarUrl: gql.sonarUrl,
      visibility: gql.visibility ?? 'Public',
      lastSyncedAt: gql.lastSyncedAt,
      linkedProjectId: gql.project?.id ?? null,
      linkedProjectName: gql.project?.name ?? null,
    };
  }

  private updateInList(updated: GqlSonarProject): void {
    const mapped = this.mapSonarProject(updated);
    const update = (list: readonly SonarProject[]) =>
      list.map((sp) => (sp.id === updated.id ? { ...sp, ...mapped } : sp));
    this._sonarProjects.update(update);
    this._allSonarProjects.update(update);
  }
}
