import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import {
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
} from '@resources/data/resource-filter-options.data';
import type { BonusEligibility, Project } from '@resources/types/project.types';
import type { Employee, EmployeePosition } from '@resources/types/employee.types';
import type { ClockItEntry } from '@resources/types/clock-it.types';
import {
  GET_EMPLOYEES,
  GET_ASSIGNMENTS,
  GET_PROJECTS,
  GET_CLOCK_IT_ENTRIES,
  GET_PI_PERIODS,
  UPDATE_PROJECT_BONUS_ELIGIBILITY,
  SYNC_CLOCK_IT_ENTRIES,
  type GetEmployeesResponse,
  type GetAssignmentsResponse,
  type GetProjectsResponse,
  type GetClockItEntriesResponse,
  type GetPiPeriodsResponse,
  type UpdateProjectBonusEligibilityResponse,
  type UpdateProjectBonusEligibilityVars,
  type SyncClockItEntriesVars,
  type GqlAssignment,
} from '@resources/graphql/resources.operations';

const LARGE_PAGE = { page: 0, pageSize: 1000 };

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface ClockItFilters {
  projectId?: string;
  month?: number | null;
  year?: number | null;
}

@Injectable( { providedIn: 'root' } )
export class ResourceService {
  public readonly allProjects: Signal<readonly Project[]>;
  public readonly allEmployees: Signal<readonly Employee[]>;
  public readonly allClockItEntries: Signal<readonly ClockItEntry[]>;
  public readonly loading: Signal<boolean>;

  private readonly _allProjects = signal<readonly Project[]>( [] );
  private readonly _allEmployees = signal<readonly Employee[]>( [] );
  private readonly _allClockItEntries = signal<readonly ClockItEntry[]>( [] );
  private readonly _loading = signal( false );
  private readonly _assignments = signal<GqlAssignment[]>( [] );

  private readonly apollo = inject( Apollo );
  private readonly toast = inject( ToastService );

  constructor() {
    this.allProjects = this._allProjects.asReadonly();
    this.allEmployees = this._allEmployees.asReadonly();
    this.allClockItEntries = this._allClockItEntries.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async loadAll(): Promise<void> {
    this._loading.set( true );
    await Promise.all( [
      this.loadProjects(),
      this.loadEmployees(),
      this.loadClockItEntries( {} ),
    ] ).finally( () => this._loading.set( false ) );
  }

  public async loadProjects( type?: string ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.query<GetProjectsResponse>( {
          query: GET_PROJECTS,
          variables: {
            input: {
              page: LARGE_PAGE,
              ...( type ? { type } : {} ),
            },
          },
        } ),
      );
      if ( !result.data ) return;
      this._allProjects.set( result.data.projects.content.map( ( p ) => this.mapProject( p ) ) );
    } catch {
      this.toast.error( 'Failed to load projects.' );
    }
  }

  public async loadEmployees( seniorityLevel?: string ): Promise<void> {
    try {
      const [ empResult, assignResult ] = await Promise.all( [
        firstValueFrom(
          this.apollo.query<GetEmployeesResponse>( {
            query: GET_EMPLOYEES,
            variables: {
              input: {
                page: LARGE_PAGE,
                ...( seniorityLevel ? { seniorityLevel } : {} ),
              },
            },
          } ),
        ),
        this._assignments().length === 0
          ? firstValueFrom(
            this.apollo.query<GetAssignmentsResponse>( {
              query: GET_ASSIGNMENTS,
              variables: { input: { page: LARGE_PAGE } },
            } ),
          )
          : Promise.resolve( null ),
      ] );

      if ( !empResult.data ) return;

      if ( assignResult?.data ) {
        this._assignments.set( assignResult.data.assignments.content );
      }

      const assignmentsByEmployee = new Map<
        string,
        {
          projectName: string;
          status: 'Active' | 'Completed';
          startDate: string;
          endDate: string;
          capacity: string;
          billabilityStatus: 'Billable' | 'Not Billable';
        }[]
      >();

      for ( const a of this._assignments() ) {
        const list = assignmentsByEmployee.get( a.employee.id ) ?? [];
        list.push( {
          projectName: a.project.name,
          status: a.status === 'ACTIVE' ? 'Active' : 'Completed',
          startDate: a.startDate ?? '',
          endDate: a.endDate ?? '',
          capacity: String( a.capacity ),
          billabilityStatus: a.billabilityStatus === 'BILLABLE' ? 'Billable' : 'Not Billable',
        } );
        assignmentsByEmployee.set( a.employee.id, list );
      }

      this._allEmployees.set(
        empResult.data.employees.content.map( ( e ) => {
          const assignments = assignmentsByEmployee.get( e.id ) ?? [];
          const isBillable = assignments.some( ( a ) => a.billabilityStatus === 'Billable' );
          return {
            id: e.id,
            name: e.fullName,
            initials: this.toInitials( e.fullName ),
            position: ( e.seniorityLevel ?? '' ) as EmployeePosition,
            isBillable,
            projectAssignments: assignments,
          };
        } ),
      );
    } catch {
      this.toast.error( 'Failed to load employees.' );
    }
  }

  public async loadClockItEntries( filters: ClockItFilters ): Promise<void> {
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
      this._allClockItEntries.set(
        result.data.clockitEntries.content.map( ( e ) => ( {
          id: e.id,
          employeeName: e.employee.fullName,
          employeeInitials: this.toInitials( e.employee.fullName ),
          projectName: e.project.name,
          period: `${MONTH_NAMES[ e.periodMonth - 1 ]}-${e.periodYear}`,
        } ) ),
      );
    } catch {
      this.toast.error( 'Failed to load Clock-IT entries.' );
    }
  }

  public async updateProjectBonusEligibility(
    projectId: string,
    eligibility: BonusEligibility,
  ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<
          UpdateProjectBonusEligibilityResponse,
          UpdateProjectBonusEligibilityVars
        >( {
          mutation: UPDATE_PROJECT_BONUS_ELIGIBILITY,
          variables: {
            id: projectId,
            bonusEligibility: BONUS_ELIGIBILITY_TO_BACKEND[ eligibility ],
          },
        } ),
      );
      if ( result.data?.updateProjectBonusEligibility ) {
        const updated = result.data.updateProjectBonusEligibility;
        const mapped =
          BONUS_ELIGIBILITY_FROM_BACKEND[ updated.bonusEligibility ?? '' ] ?? eligibility;
        this._allProjects.update( ( projects ) =>
          projects.map( ( p ) => ( p.id === updated.id ? { ...p, bonusEligibility: mapped } : p ) ),
        );
      }
    } catch {
      this.toast.error( 'Failed to update bonus eligibility.' );
    }
  }

  public async syncClockItData(): Promise<void> {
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
      await this.loadClockItEntries( {} );
      this.toast.success( 'Clock-IT data synced successfully.' );
    } catch {
      this.toast.error( 'Failed to sync Clock-IT data.' );
    }
  }

  private async fetchActivePiPeriodId(): Promise<string | null> {
    const result = await firstValueFrom(
      this.apollo.query<GetPiPeriodsResponse>( {
        query: GET_PI_PERIODS,
        variables: { input: LARGE_PAGE },
      } ),
    );
    const active = result.data?.piPeriods?.content?.find( ( p ) => p.isActive );
    return active?.id ?? null;
  }

  private mapProject( p: {
    id: string;
    name: string;
    clientName: string | null;
    type: string | null;
    bonusEligibility: string | null;
    status: string | null;
  } ): Project {
    return {
      id: p.id,
      name: p.name,
      clientName: p.clientName ?? undefined,
      projectType: ( p.type === 'Client' ? 'Client' : 'Internal' ) as Project[ 'projectType' ],
      bonusEligibility: BONUS_ELIGIBILITY_FROM_BACKEND[ p.bonusEligibility ?? '' ] ?? 'Client',
      status: ( p.status === 'Active' || p.status === 'ACTIVE'
        ? 'Active'
        : 'Inactive' ) as Project[ 'status' ],
    };
  }

  private toInitials( fullName: string ): string {
    const parts = fullName.trim().split( /\s+/ );
    if ( parts.length >= 2 ) return `${parts[ 0 ][ 0 ]}${parts[ 1 ][ 0 ]}`.toUpperCase();
    return parts[ 0 ].substring( 0, 2 ).toUpperCase();
  }
}
