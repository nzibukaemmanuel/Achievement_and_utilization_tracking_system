import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import type { ClockItEntry } from '@resources/types/clock-it.types';
import { ClockItFilters } from '@core/interfaces/resource.interfaces';
import { GET_CLOCK_IT_ENTRIES, GET_PI_PERIODS } from '@graphql/queries/resource.queries';
import { SYNC_CLOCK_IT_ENTRIES } from '@graphql/mutations/resource.mutations';
import type { GetClockItEntriesResponse, SyncClockItEntriesVars } from '@core/types/resource.types';
import type { FilterOption } from '@shared/types/filter-option';
import { MONTH_NAMES } from '@core/data/date.data';
import { getPageButtonClasses, usePagination } from '@shared/utils/pagination.utils';
import { ProjectsService } from './projects.service';
import { PiStatus } from '@core/types/pi.types';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

@Injectable()
export class ClockItService {
  public readonly entries: Signal<readonly ClockItEntry[]>;
  public readonly loading: Signal<boolean>;

  // UI state
  public readonly searchQuery = signal( '' );
  public readonly projectFilter = signal( '' );
  public readonly periodFilter = signal( '' );

  private readonly _entries = signal<readonly ClockItEntry[]>( [] );
  private readonly _loading = signal( false );
  private month: number | null = null;
  private year: number | null = null;

  private readonly apollo = inject( Apollo );
  private readonly toast = inject( ToastService );
  private readonly projectsSvc = inject( ProjectsService );

  public readonly projectOptions = computed( (): FilterOption[] => [
    { value: '', label: 'All projects' },
    ...this.projectsSvc.projects().map( ( p ) => ( { value: p.id, label: p.name } ) ),
  ] );

  public readonly filteredEntries = computed( () => {
    const q = this.searchQuery().toLowerCase();
    return this.entries().filter( ( e ) => !q || e.employeeName.toLowerCase().includes( q ) );
  } );

  public readonly pagination = usePagination( this.filteredEntries );

  constructor() {
    this.entries = this._entries.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async load( filters: ClockItFilters ): Promise<void> {
    this._loading.set( true );
    try {
      const { projectId, month, year } = filters;
      const result = await firstValueFrom(
        this.apollo.query<GetClockItEntriesResponse>( {
          query: GET_CLOCK_IT_ENTRIES,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...( projectId ? { projectId } : {} ),
              ...( month != null ? { month } : {} ),
              ...( year != null ? { year } : {} ),
            },
          },
        } ),
      );
      if ( !result.data ) return;
      this._entries.set(
        result.data.clockitEntries.content.map( ( e ) => ( {
          id: e.id,
          employeeName: e.employee.fullName,
          employeeInitials: this.toInitials( e.employee.fullName ),
          projectName: e.project.name,
          period: `${MONTH_NAMES[e.periodMonth - 1]}-${e.periodYear}`,
        } ) ),
      );
    } catch {
      this.toast.error( 'Failed to load Clock-IT entries.' );
    } finally {
      this._loading.set( false );
    }
  }

  public async sync(): Promise<void> {
    this._loading.set( true );
    try {
      const activePeriodId = await this.fetchActivePiPeriodId();
      if ( !activePeriodId ) {
        this.toast.error( 'No active PI period found. Cannot sync Clock-IT data.' );
        return;
      }
      await firstValueFrom(
        this.apollo.mutate<unknown, SyncClockItEntriesVars>( {
          mutation: SYNC_CLOCK_IT_ENTRIES,
          variables: { piPeriodId: activePeriodId },
        } ),
      );
      await this.load( {} );
      this.toast.success( 'Clock-IT data synced successfully.' );
    } catch {
      this.toast.error( 'Failed to sync Clock-IT data.' );
    } finally {
      this._loading.set( false );
    }
  }

  public onSearch( value: string ): void {
    this.searchQuery.set( value );
    this.pagination.reset();
  }

  public onProjectFilter( projectId: string ): void {
    this.projectFilter.set( projectId );
    this.pagination.reset();
    void this.load( { projectId, month: this.month, year: this.year } );
  }

  public onPeriodFilter( period: string ): void {
    this.periodFilter.set( period );
    this.pagination.reset();
    if ( !period ) {
      this.month = null;
      this.year = null;
    } else {
      const [monthName, yearStr] = period.split( '-' );
      this.month = MONTH_NAMES.indexOf( monthName ) + 1;
      this.year = Number( yearStr );
    }
    void this.load( { projectId: this.projectFilter(), month: this.month, year: this.year } );
  }

  public navigateToPage( pageNumber: number | '...' ): void {
    if ( typeof pageNumber === 'number' ) {
      this.pagination.goTo( pageNumber );
    }
  }

  public getPageButtonClasses( pageNumber: number ): string {
    return getPageButtonClasses( this.pagination.currentPage(), pageNumber );
  }

  private async fetchActivePiPeriodId(): Promise<string | null> {
    const result = await firstValueFrom(
      this.apollo.query<{ piPeriods: { content: { id: string; status: PiStatus }[] } }>( {
        query: GET_PI_PERIODS,
        variables: { input: { page: LARGE_PAGE } },
      } ),
    );
    const active = result.data?.piPeriods?.content?.find( ( p ) => p.status === 'ACTIVE' );
    return active?.id ?? null;
  }

  private toInitials( fullName: string ): string {
    const parts = fullName.trim().split( /\s+/ );
    if ( parts.length >= 2 ) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return parts[0].substring( 0, 2 ).toUpperCase();
  }
}
