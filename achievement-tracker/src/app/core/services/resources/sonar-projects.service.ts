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

const LARGE_PAGE = { page: 0, pageSize: 100 };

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

  public readonly filteredProjects = computed( () => {
    const q = this.searchQuery().toLowerCase();
    const pf = this.projectFilter();
    const lf = this.linkedFilter();
    return this._sonarProjects().filter( ( sp ) => {
      if ( q && !sp.name.toLowerCase().includes( q ) ) return false;
      if ( pf && sp.linkedProjectId !== pf ) return false;
      if ( lf === 'linked' && !sp.linkedProjectId ) return false;
      if ( lf === 'unlinked' && sp.linkedProjectId ) return false;
      return true;
    } );
  } );

  public readonly linkedProjectOptions = computed( (): FilterOption[] => {
    const seen = new Set<string>();
    const options: FilterOption[] = [{ value: '', label: 'All projects' }];
    for ( const sp of this._sonarProjects() ) {
      if ( sp.linkedProjectId && sp.linkedProjectName && !seen.has( sp.linkedProjectId ) ) {
        seen.add( sp.linkedProjectId );
        options.push( { value: sp.linkedProjectId, label: sp.linkedProjectName } );
      }
    }
    return options;
  } );

  public readonly pagination = usePagination( this.filteredProjects );

  private readonly _sonarProjects = signal<readonly SonarProject[]>( [] );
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
          variables: { input: { page: LARGE_PAGE } },
          fetchPolicy: 'network-only',
        } ),
      );
      if ( !result.data ) return;
      this._sonarProjects.set( result.data.sonarProjects.content.map( this.mapSonarProject ) );
      const latest = result.data.sonarProjects.content[0]?.lastSyncedAt ?? '';
      this.lastSyncedDate.set( formatDateShort( latest ) );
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
    this.pagination.reset();
  }

  public onProjectFilter( value: string ): void {
    this.projectFilter.set( value );
    this.pagination.reset();
  }

  public onLinkedFilter( value: string ): void {
    this.linkedFilter.set( value );
    this.pagination.reset();
  }

  public navigateToPage( pageNumber: number | '...' ): void {
    if ( typeof pageNumber === 'number' ) {
      this.pagination.goTo( pageNumber );
    }
  }

  public getPageButtonClasses( pageNumber: number ): string {
    return getPageButtonClasses( this.pagination.currentPage(), pageNumber );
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
    this._sonarProjects.update( ( list ) =>
      list.map( ( sp ) =>
        sp.id === updated.id
          ? {
            ...sp,
            linkedProjectId: updated.project?.id ?? null,
            linkedProjectName: updated.project?.name ?? null,
          }
          : sp,
      ),
    );
  }
}
