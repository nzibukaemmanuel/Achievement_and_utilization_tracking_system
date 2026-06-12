import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { getPageButtonClasses, usePagination } from '@helpers/pagination.utils';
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
import { formatDateShort } from '@helpers/date.utils';

@Injectable()
export class SonarProjectsService {
  public readonly loading: Signal<boolean>;

  public readonly searchQuery = signal( '' );
  public readonly projectFilter = signal( '' );
  public readonly linkedFilter = signal( '' );
  public readonly lastSyncedDate = signal( '' );

  // Linking state
  public readonly linkingProject = signal<SonarProject | null>( null );
  public readonly selectedLinkProjectId = signal<string | null>( null );
  public readonly linkProjectSearch = signal( '' );
  public readonly linkProjectTypeFilter = signal( '' );

  public readonly filteredProjects = computed( () => [...this._sonarProjects()] );

  public readonly linkedProjectOptions = computed( (): FilterOption[] => {
    const seen = new Set<string>();
    const options: FilterOption[] = [{ value: '', label: 'All projects' }];
    for ( const sp of this._allSonarProjects() ) {
      if ( sp.linkedProjectId && sp.linkedProjectName && !seen.has( sp.linkedProjectId ) ) {
        seen.add( sp.linkedProjectId );
        options.push( { value: sp.linkedProjectId, label: sp.linkedProjectName } );
      }
    }
    return options;
  } );

  public readonly pagination = usePagination( this.filteredProjects );

  private readonly _sonarProjects = signal<readonly SonarProject[]>( [] );
  private readonly _allSonarProjects = signal<readonly SonarProject[]>( [] );
  private readonly _loading = signal( false );
  private readonly apollo = inject( Apollo );
  private readonly toast = inject( ToastService );

  constructor() {
    this.loading = this._loading.asReadonly();
  }

  public async load(): Promise<void> {
    this._loading.set( true );
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetSonarProjectsResponse>( {
          query: GET_SONAR_PROJECTS,
          variables: { input: { page: { page: 0, pageSize: 10 } } },
          fetchPolicy: 'network-only',
        } ),
      );
      if ( !result.data ) return;
      const projects = result.data.sonarProjects.content.map( this.mapSonarProject );
      this._allSonarProjects.set( projects );
      const latest = result.data.sonarProjects.content[0]?.lastSyncedAt ?? '';
      this.lastSyncedDate.set( formatDateShort( latest ) );
      const hasActiveFilter = this.searchQuery() || this.projectFilter() || this.linkedFilter();
      if ( hasActiveFilter ) {
        await this.fetchFiltered();
      } else {
        this._sonarProjects.set( projects );
      }
    } catch {
      this.toast.error( 'Failed to load Sonar projects.' );
    } finally {
      this._loading.set( false );
    }
  }

  public async sync(): Promise<void> {
    this._loading.set( true );
    try {
      await firstValueFrom(
        this.apollo.mutate<TriggerSonarProjectSyncResponse, Record<string, never>>( {
          mutation: TRIGGER_SONAR_PROJECT_SYNC,
        } ),
      );
      await this.load();
      this.toast.success( 'Sonar Projects synced successfully.' );
    } catch {
      this.toast.error( 'Failed to sync Sonar Projects.' );
    } finally {
      this._loading.set( false );
    }
  }

  public async linkProject( sonarProjectId: string, projectId: string ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<LinkSonarProjectResponse, LinkSonarProjectVars>( {
          mutation: LINK_SONAR_PROJECT,
          variables: { sonarProjectId, projectId },
        } ),
      );
      if ( result.data?.linkSonarProject ) {
        this.updateInList( result.data.linkSonarProject );
        this.toast.success( 'Project linked successfully.' );
      }
    } catch {
      this.toast.error( 'Failed to link project.' );
    }
  }

  public async unlinkProject( sonarProjectId: string ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<UnlinkSonarProjectResponse, UnlinkSonarProjectVars>( {
          mutation: UNLINK_SONAR_PROJECT,
          variables: { sonarProjectId },
        } ),
      );
      if ( result.data?.unlinkSonarProject ) {
        this.updateInList( result.data.unlinkSonarProject );
      }
    } catch {
      this.toast.error( 'Failed to unlink project.' );
    }
  }

  public startLinking( sp: SonarProject ): void {
    this.linkingProject.set( sp );
    this.selectedLinkProjectId.set( null );
    this.linkProjectSearch.set( '' );
    this.linkProjectTypeFilter.set( '' );
  }

  public cancelLinking(): void {
    this.linkingProject.set( null );
    this.selectedLinkProjectId.set( null );
    this.linkProjectSearch.set( '' );
    this.linkProjectTypeFilter.set( '' );
  }

  public async confirmLinking(): Promise<void> {
    const sp = this.linkingProject();
    const projectId = this.selectedLinkProjectId();
    if ( !sp || !projectId ) return;
    await this.linkProject( sp.id, projectId );
    this.cancelLinking();
  }

  public onSearch( value: string ): void {
    this.searchQuery.set( value );
  }

  public onSearchSubmit( value: string ): void {
    this.searchQuery.set( value );
    this.pagination.reset();
    void this.fetchFiltered();
  }

  public onProjectFilter( value: string ): void {
    this.projectFilter.set( value );
    this.pagination.reset();
    void this.fetchFiltered();
  }

  public onLinkedFilter( value: string ): void {
    this.linkedFilter.set( value );
    this.pagination.reset();
    void this.fetchFiltered();
  }

  public navigateToPage( pageNumber: number | '...' ): void {
    if ( typeof pageNumber === 'number' ) {
      this.pagination.goTo( pageNumber );
    }
  }

  public getPageButtonClasses( pageNumber: number ): string {
    return getPageButtonClasses( this.pagination.currentPage(), pageNumber );
  }

  private async fetchFiltered(): Promise<void> {
    const name = this.searchQuery() || undefined;
    const projectId = this.projectFilter() || undefined;
    const lf = this.linkedFilter();
    let linked: boolean | undefined;
    if ( lf === 'linked' ) linked = true;
    else if ( lf === 'unlinked' ) linked = false;

    this._loading.set( true );
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetSonarProjectsResponse>( {
          query: GET_SONAR_PROJECTS,
          variables: { input: { name, projectId, linked, page: { page: 0, pageSize: 10 } } },
          fetchPolicy: 'network-only',
        } ),
      );
      if ( !result.data ) return;
      this._sonarProjects.set( result.data.sonarProjects.content.map( this.mapSonarProject ) );
    } catch {
      this.toast.error( 'Failed to load Sonar projects.' );
    } finally {
      this._loading.set( false );
    }
  }

  private mapSonarProject( gql: GqlSonarProject ): SonarProject {
    return {
      id: gql.id,
      name: gql.name,
      sonarKey: gql.sonarKey,
      visibility: gql.visibility ?? 'Public',
      lastSyncedAt: gql.lastSyncedAt,
      linkedProjectId: gql.project?.id ?? null,
      linkedProjectName: gql.project?.name ?? null,
    };
  }

  private updateInList( updated: GqlSonarProject ): void {
    const mapped = this.mapSonarProject( updated );
    const update = ( list: readonly SonarProject[] ) =>
      list.map( ( sp ) => ( sp.id === updated.id ? { ...sp, ...mapped } : sp ) );
    this._sonarProjects.update( update );
    this._allSonarProjects.update( update );
  }
}
