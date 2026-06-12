import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { BonusScoresState } from '@core/types/store.types';
import type { BonusScoreRow } from '@core/types/bonus-scores.types';

export const BonusScoresStore = signalStore(
  withState<BonusScoresState>( {
    piPeriodId: null,
    employeeSearch: '',
    selectedPosition: '',
    currentPage: 1,
  } ),
  withComputed( ( store ) => {
    const bonusScoresService = inject( BonusScoresService );
    const bonusCalculatorService = inject( BonusCalculatorService );
    const piService = inject( PiService );

    const selectedPiPeriod = computed( () =>
      piService.piPeriods().find( ( p ) => p.id === store.piPeriodId() ) ?? null,
    );

    const meta = computed( () => bonusScoresService.bonusesMeta() );

    const tableRows = computed( (): BonusScoreRow[] => {
      const search = store.employeeSearch().toLowerCase().trim();
      const selectedPosition = store.selectedPosition();

      return bonusScoresService.bonuses()
        .map( ( bonus ) => ( {
          id: bonus.id,
          employee: { id: bonus.employee.id, fullName: bonus.employee.fullName },
          score: bonus.score,
          amount: bonus.amount,
          seniorityLevel: bonus.employee.seniorityLevel.name,
          maxBonusPerPosition: bonus.employee.seniorityLevel.clientBillableAmt,
        } ) )
        .filter( ( row ) => {
          if ( search && !row.employee.fullName.toLowerCase().includes( search ) ) return false;
          if ( selectedPosition && row.seniorityLevel !== selectedPosition ) return false;
          return true;
        } );
    } );

    const positionOptions = computed( () => {
      const seen = new Set<string>();
      const options: { value: string; label: string }[] = [{ value: '', label: 'All Positions' }];
      for ( const bonus of bonusScoresService.bonuses() ) {
        const level = bonus.employee.seniorityLevel.name;
        if ( level && !seen.has( level ) ) {
          seen.add( level );
          options.push( { value: level, label: level } );
        }
      }
      return options;
    } );

    const lastCalculated = computed( () => {
      const bonuses = bonusScoresService.bonuses();
      if ( !bonuses.length ) return null;
      const max = bonuses.map( ( b ) => b.updatedAt ).reduce( ( a, b ) => ( a > b ? a : b ), '' );
      if ( !max ) return null;
      const d = new Date( max );
      const dd = String( d.getDate() ).padStart( 2, '0' );
      const mm = String( d.getMonth() + 1 ).padStart( 2, '0' );
      const yy = String( d.getFullYear() ).slice( 2 );
      return `${dd}/${mm}/${yy}`;
    } );

    return {
      loading: computed( () => bonusScoresService.loading() ),
      modalLoading: computed( () => bonusScoresService.modalLoading() ),
      computing: computed( () => bonusCalculatorService.computing() ),
      monthlyEarnedBonuses: computed( () => bonusScoresService.monthlyEarnedBonuses() ),
      tableRows,
      totalPages: computed( () => meta().totalPages ),
      totalElements: computed( () => meta().totalElements ),
      pageRangeEnd: computed( () => Math.min( store.currentPage() * PAGE_SIZE, meta().totalElements ) ),
      pageNumbers: computed( () => buildPageNumbers( meta().totalPages, store.currentPage() ) ),
      selectedPiPeriod,
      positionOptions,
      lastCalculated,
      piPeriodOptions: computed( () => [
        { value: '', label: 'All PI Periods' },
        ...piService.piPeriods().map( ( p ) => ( { value: p.id, label: p.code } ) ),
      ] ),
      breadcrumbItems: computed( () => [
        { label: 'Monthly Scores', routerLink: '/bonus-calculator' },
        { label: 'Bonus Scores' },
      ] ),
    };
  } ),
  withMethods( ( store ) => {
    const bonusScoresService = inject( BonusScoresService );
    const bonusCalculatorService = inject( BonusCalculatorService );
    const toast = inject( ToastService );

    async function reloadBonuses(): Promise<void> {
      await bonusScoresService.loadBonuses( {
        piPeriodId: store.piPeriodId(),
        page: store.currentPage(),
      } );
    }

    return {
      async init( piPeriodId: string | null ): Promise<void> {
        patchState( store, { piPeriodId, currentPage: 1 } );
        await reloadBonuses();
      },
      async selectPiPeriod( piPeriodId: string ): Promise<void> {
        patchState( store, { piPeriodId: piPeriodId || null, selectedPosition: '', currentPage: 1 } );
        await reloadBonuses();
      },
      setEmployeeSearch( query: string ): void {
        patchState( store, { employeeSearch: query } );
      },
      searchEmployees( name: string ): void {
        patchState( store, { employeeSearch: name } );
      },
      filterByPosition( position: string ): void {
        patchState( store, { selectedPosition: position } );
      },
      async openEmployeeModal( employeeId: string ): Promise<void> {
        await bonusScoresService.loadMonthlyEarnedBonuses( employeeId, store.piPeriodId() );
      },
      async goToPage( n: number ): Promise<void> {
        patchState( store, { currentPage: n } );
        await reloadBonuses();
      },
      async nextPage(): Promise<void> {
        patchState( store, ( s ) => ( {
          currentPage: Math.min( s.currentPage + 1, bonusScoresService.bonusesMeta().totalPages ),
        } ) );
        await reloadBonuses();
      },
      async prevPage(): Promise<void> {
        patchState( store, ( s ) => ( { currentPage: Math.max( s.currentPage - 1, 1 ) } ) );
        await reloadBonuses();
      },
      async computeScores(): Promise<void> {
        const piPeriodId = store.piPeriodId();
        if ( !piPeriodId ) {
          toast.error( 'Please select a PI period to compute scores.' );
          return;
        }
        try {
          await bonusCalculatorService.compute( piPeriodId );
          toast.success( 'Bonus scores computed successfully.' );
          await reloadBonuses();
        } catch {
          toast.error( 'Failed to compute bonus scores.' );
        }
      },
    };
  } ),
  withHooks( {
    onInit() {
      const piService = inject( PiService );
      void piService.load();
    },
  } ),
);
