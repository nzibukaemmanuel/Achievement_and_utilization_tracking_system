import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { PageMeta } from '@core/types/gql-page.types';
import type {
  BonusMonthlyGroup,
  PiEarnedBonus,
  PiEarnedBonusLoadParams,
} from '@core/types/bonus-scores.types';
import { GET_BONUS_MONTHLY_SCORES, GET_PI_EARNED_BONUSES } from '@graphql/queries/bonus-scores.queries';

@Injectable( { providedIn: 'root' } )
export class BonusScoresService {
  public readonly bonuses: Signal<PiEarnedBonus[]>;
  public readonly monthlyGroups: Signal<BonusMonthlyGroup[]>;
  public readonly bonusesMeta: Signal<PageMeta>;
  public readonly loading: Signal<boolean>;

  private readonly _bonuses = signal<PiEarnedBonus[]>( [] );
  private readonly _monthlyGroups = signal<BonusMonthlyGroup[]>( [] );
  private readonly _bonusesMeta = signal<PageMeta>( { totalElements: 0, totalPages: 1, currentPage: 0 } );
  private readonly _loading = signal( false );
  private readonly apollo = inject( Apollo );
  private readonly toast = inject( ToastService );

  constructor() {
    this.bonuses = this._bonuses.asReadonly();
    this.monthlyGroups = this._monthlyGroups.asReadonly();
    this.bonusesMeta = this._bonusesMeta.asReadonly();
    this.loading = this._loading.asReadonly();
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

  /** Loads all monthly score groups for a PI period (large page, no pagination).
   *  Used for project/seniority enrichment and modal data. */
  public async loadMonthlyGroups( piPeriodId: string | null ): Promise<void> {
    try {
      const { data } = await firstValueFrom(
        this.apollo.query( {
          query: GET_BONUS_MONTHLY_SCORES,
          variables: {
            input: {
              piPeriodId: piPeriodId ?? null,
              page: { page: 0, pageSize: 200, sortBy: 'periodYear', sortDirection: 'DESC' },
            },
          },
          fetchPolicy: 'network-only',
        } ),
      );
      if ( data ) {
        this._monthlyGroups.set( data.individualMonthlyScores.content );
      }
    } catch {
      this.toast.error( 'Failed to load monthly score details.' );
    }
  }
}
