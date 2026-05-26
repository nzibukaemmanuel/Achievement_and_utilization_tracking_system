import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { Pi, CreatePiInput } from '@pi/types/pi.types';
import {
  LIST_PI_PERIODS,
  CREATE_PI_PERIOD,
  UPDATE_PI_PERIOD,
  DELETE_PI_PERIOD,
} from '@pi/graphql/pi.operations';
import {
  type ListPiPeriodsResponse,
  type CreatePiPeriodResponse,
  type UpdatePiPeriodResponse,
  type DeletePiPeriodResponse,
  type ListPiPeriodsVars,
  type CreatePiPeriodVars,
  type UpdatePiPeriodVars,
  type DeletePiPeriodVars,
  type GqlPiPeriod,
  type GqlPiStatus,
} from '@pi/types/pi.models';
@Injectable( { providedIn: 'root' } )
export class PiService {
  public readonly piPeriods: Signal<Pi[]>;
  public readonly loading: Signal<boolean>;

  private readonly _piPeriods = signal<Pi[]>( [] );
  private readonly _loading = signal( false );
  private readonly apollo = inject( Apollo );
  private readonly toast = inject( ToastService );

  constructor() {
    this.piPeriods = this._piPeriods.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public load(): void {
    this._loading.set( true );
    firstValueFrom(
      this.apollo.query<ListPiPeriodsResponse, ListPiPeriodsVars>( {
        query: LIST_PI_PERIODS,
        variables: { input: { name: '', status: null, page: { page: 0, pageSize: 1000 } } },
        fetchPolicy: 'network-only',
      } ),
    )
      .then( ( { data } ) => {
        if ( !data ) return;
        this._piPeriods.set( data.piPeriods.content.map( this.mapPiPeriod ) );
      } )
      .catch( () => {
        this.toast.error( 'Failed to load PI periods.' );
      } )
      .finally( () => this._loading.set( false ) );
  }

  public async create( input: CreatePiInput ): Promise<void> {

    if ( !input.startDate || !input.endDate ) throw new Error( 'Start and end dates are required.' );
    const result = await firstValueFrom(
      this.apollo.mutate<CreatePiPeriodResponse, CreatePiPeriodVars>( {
        mutation: CREATE_PI_PERIOD,
        variables: {
          input: {
            startDate: this.toDateString( input.startDate ),
            endDate: this.toDateString( input.endDate ),
            frameworkId: Number.parseInt( input.scoringFrameworkId, 10 ),
          },
        },
      } ),
    );
    if ( !result.data?.createNewPiPeriod ) throw new Error( 'Failed to create PI period.' );
    const created = this.mapPiPeriod( result.data.createNewPiPeriod );
    this._piPeriods.update( ( list ) => [ created, ...list ] );
  }

  public async activate( id: string ): Promise<void> {
    await this.setStatus( id, 'ACTIVE' );
  }

  public async deactivate( id: string ): Promise<void> {
    await this.setStatus( id, 'UPCOMING' );
  }

  public async delete( id: string ): Promise<void> {
    await firstValueFrom(
      this.apollo.mutate<DeletePiPeriodResponse, DeletePiPeriodVars>( {
        mutation: DELETE_PI_PERIOD,
        variables: { id: Number.parseInt( id, 10 ) },
      } ),
    );
    this._piPeriods.update( ( list ) => list.filter( ( p ) => p.id !== id ) );
  }

  private async setStatus( id: string, status: GqlPiStatus ): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdatePiPeriodResponse, UpdatePiPeriodVars>( {
        mutation: UPDATE_PI_PERIOD,
        variables: { id: Number.parseInt( id, 10 ), input: { status } },
      } ),
    );
    if ( result.data?.updatePiPeriod ) {
      const updated = this.mapPiPeriod( result.data.updatePiPeriod );
      this._piPeriods.update( ( list ) => list.map( ( p ) => ( p.id === id ? updated : p ) ) );
    }
  }

  private mapPiPeriod( gql: GqlPiPeriod ): Pi {
    return {
      id: gql.id,
      code: gql.code,
      startDate: gql.startDate,
      endDate: gql.endDate ?? null,
      status: gql.status,
    };
  }

  private toDateString( date: Date ): string {
    return date.toISOString().split( 'T' )[ 0 ];
  }
}
