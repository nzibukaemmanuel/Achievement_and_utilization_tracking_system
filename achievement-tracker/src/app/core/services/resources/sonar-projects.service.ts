import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { getPageButtonClasses, usePagination } from '@helpers/pagination.utils';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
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

  // Linking state
  public readonly isLinking = signal(false);
  public readonly selectedSonarProjectIds = signal<string[]>([]);
  public readonly selectedLinkProjectId = signal<string | null>(null);
  public readonly linkProjectSearch = signal('');
  public readonly linkProjectTypeFilter = signal('');

  // Pending link from redirect
  public readonly pendingLinkProjectId = signal<string | null>(null);
  public readonly pendingLinkProjectName = signal<string | null>(null);
  public readonly pendingReturnUrl = signal<string | null>(null);

  public readonly filteredProjects = computed(() => [...this._sonarProjects()]);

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

  public readonly pagination = usePagination(this.filteredProjects);

  private readonly _sonarProjects = signal<readonly SonarProject[]>([]);
  private readonly _allSonarProjects = signal<readonly SonarProject[]>([]);
  private readonly _loading = signal(false);
  private readonly _loadingInitial = signal(false);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  constructor() {
    this.loading = this._loading.asReadonly();
    this.loadingInitial = this._loadingInitial.asReadonly();
  }

  public async load(): Promise<void> {
    this._loading.set(true);
    this._loadingInitial.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetSonarProjectsResponse>({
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
      this._sonarProjects.set(projects);
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._loading.set(false);
      this._loadingInitial.set(false);
    }
  }

  public async sync(): Promise<void> {
    this._loading.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate<TriggerSonarProjectSyncResponse, Record<string, never>>({
          mutation: TRIGGER_SONAR_PROJECT_SYNC,
        }),
      );
      await this.load();
      this.toast.success('Sonar Projects synced successfully.');
    } catch {
      // Apollo errorLink handles the toast
    } finally {
      this._loading.set(false);
    }
  }

  public async fetchLinkedByProject(projectId: string): Promise<SonarProject[]> {
    const result = await firstValueFrom(
      this.apollo.query<GetSonarProjectsResponse>({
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
        this.apollo.mutate<LinkSonarProjectResponse, LinkSonarProjectVars>({
          mutation: LINK_SONAR_PROJECT,
          variables: { sonarProjectIds, projectId },
        }),
      );
      if (result.data?.linkSonarProject) {
        result.data.linkSonarProject.forEach((sp) => this.updateInList(sp));
        this.toast.success('Project linked successfully.');
      }
    } catch {
      // Apollo errorLink handles the toast
    }
  }

  public async unlinkProject(sonarProjectId: string): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<UnlinkSonarProjectResponse, UnlinkSonarProjectVars>({
          mutation: UNLINK_SONAR_PROJECT,
          variables: { sonarProjectId },
        }),
      );
      if (result.data?.unlinkSonarProject) {
        this.updateInList(result.data.unlinkSonarProject);
      }
    } catch {
      // Apollo errorLink handles the toast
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
      void this.router.navigateByUrl(returnUrl);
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
    this.pagination.reset();
    return this.fetchFiltered();
  }

  public onProjectFilter(value: string): Promise<void> {
    this.projectFilter.set(value);
    this.pagination.reset();
    return this.fetchFiltered();
  }

  public onLinkedFilter(value: string): Promise<void> {
    this.linkedFilter.set(value);
    this.pagination.reset();
    return this.fetchFiltered();
  }

  public navigateToPage(pageNumber: number | '...'): void {
    if (typeof pageNumber === 'number') {
      this.pagination.goTo(pageNumber);
    }
  }

  public getPageButtonClasses(pageNumber: number): string {
    return getPageButtonClasses(this.pagination.currentPage(), pageNumber);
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
        this.apollo.query<GetSonarProjectsResponse>({
          query: GET_SONAR_PROJECTS,
          variables: { input: { name, projectId, linked, page: LARGE_PAGE } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._sonarProjects.set(result.data.sonarProjects.content.map(this.mapSonarProject));
    } catch {
      // Apollo errorLink handles the toast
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
