import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  MonthlyEarnedBonus,
  PiEarnedBonus,
  PiEarnedBonusLoadParams,
} from '@core/types/bonus-scores.types';
import { GET_MONTHLY_EARNED_BONUSES, GET_PI_EARNED_BONUSES } from '@graphql/queries/bonus-scores.queries';

@Injectable( { providedIn: 'root' } )
export class BonusScoresService {
  public readonly bonuses: Signal<PiEarnedBonus[]>;
  public readonly monthlyEarnedBonuses: Signal<MonthlyEarnedBonus[]>;
  public readonly bonusesMeta: Signal<PageMeta>;
  public readonly loading: Signal<boolean>;
  public readonly modalLoading: Signal<boolean>;

  private readonly _bonuses = signal<PiEarnedBonus[]>( [] );
  private readonly _monthlyEarnedBonuses = signal<MonthlyEarnedBonus[]>( [] );
  private readonly _bonusesMeta = signal<PageMeta>( { totalElements: 0, totalPages: 1, currentPage: 0 } );
  private readonly _loading = signal( false );
  private readonly _modalLoading = signal( false );
  private readonly apollo = inject( Apollo );
  private readonly toast = inject( ToastService );

  constructor() {
    this.bonuses = this._bonuses.asReadonly();
    this.monthlyEarnedBonuses = this._monthlyEarnedBonuses.asReadonly();
    this.bonusesMeta = this._bonusesMeta.asReadonly();
    this.loading = this._loading.asReadonly();
    this.modalLoading = this._modalLoading.asReadonly();
  }

  public async loadBonuses( params: PiEarnedBonusLoadParams = {} ): Promise<void> {
    this._loading.set( true );
    try {
      const { data } = await firstValueFrom(
        this.apollo.query( {
          query: GET_PI_EARNED_BONUSES,
          variables: {
            input: {
              piPeriodId: params.piPeriodId ?? null,
              page: {
                page: ( params.page ?? 1 ) - 1,
                pageSize: 10,
              },
            },
          },
          fetchPolicy: 'network-only',
        } ),
      );
      if ( data ) {
        this._bonuses.set( data.piEarnedBonuses.content );
        this._bonusesMeta.set( data.piEarnedBonuses.meta );
      }
    } catch {
      this.toast.error( 'Failed to load bonus scores.' );
    } finally {
      this._loading.set( false );
    }
  }

  public async loadMonthlyEarnedBonuses( employeeId: string, piPeriodId: string | null ): Promise<void> {
    this._modalLoading.set( true );
    try {
      const { data } = await firstValueFrom(
        this.apollo.query( {
          query: GET_MONTHLY_EARNED_BONUSES,
          variables: {
            input: {
              piPeriodId,
              employeeId,
              page: { page: 0, pageSize: 200 },
            },
          },
          fetchPolicy: 'network-only',
        } ),
      );
      if ( data ) {
        this._monthlyEarnedBonuses.set( data.monthlyEarnedBonuses.content );
      }
    } catch {
      this.toast.error( 'Failed to load monthly bonus details.' );
    } finally {
      this._modalLoading.set( false );
    }
  }
}
