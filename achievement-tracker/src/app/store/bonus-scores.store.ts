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
import type { BonusMonthlyGroup, BonusScoreRow } from '@core/types/bonus-scores.types';

export const BonusScoresStore = signalStore(
  withState<BonusScoresState>( {
    piPeriodId: null,
    employeeSearch: '',
    projectId: null,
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

    /** Map of employeeId → BonusMonthlyGroup for O(1) enrichment lookups. */
    const monthlyGroupMap = computed( () => {
      const map = new Map<string, BonusMonthlyGroup>();
      for ( const g of bonusScoresService.monthlyGroups() ) {
        map.set( g.employeeId, g );
      }
      return map;
    } );

    /** Joined table rows: PiEarnedBonus enriched with project name + seniority, filtered client-side. */
    const tableRows = computed( (): BonusScoreRow[] => {
      const groupMap = monthlyGroupMap();
      const search = store.employeeSearch().toLowerCase().trim();
      const projectId = store.projectId();

      return bonusScoresService.bonuses()
        .map( ( bonus ) => {
          const group = groupMap.get( bonus.employee.id );
          return {
            id: bonus.id,
            employee: bonus.employee,
            score: bonus.score,
            amount: bonus.amount,
            projectName: group?.primary.project.name ?? '—',
            projectId: group?.primary.project.id ?? '',
            seniorityLevel: group?.primary.seniorityLevel ?? '—',
          };
        } )
        .filter( ( row ) => {
          if ( search && !row.employee.fullName.toLowerCase().includes( search ) ) return false;
          if ( projectId && row.projectId !== projectId ) return false;
          return true;
        } );
    } );

    const projectOptions = computed( () => {
      const seen = new Set<string>();
      const options: { value: string; label: string }[] = [{ value: '', label: 'All Projects' }];
      for ( const g of bonusScoresService.monthlyGroups() ) {
        if ( !seen.has( g.primary.project.id ) ) {
          seen.add( g.primary.project.id );
          options.push( { value: g.primary.project.id, label: g.primary.project.name } );
        }
      }
      return options;
    } );

    const lastCalculated = computed( () => {
      const groups = bonusScoresService.monthlyGroups();
      if ( !groups.length ) return null;
      const max = groups
        .map( ( g ) => g.primary.computedAt )
        .reduce( ( a, b ) => ( a > b ? a : b ), '' );
      if ( !max ) return null;
      const d = new Date( max );
      const dd = String( d.getDate() ).padStart( 2, '0' );
      const mm = String( d.getMonth() + 1 ).padStart( 2, '0' );
      const yy = String( d.getFullYear() ).slice( 2 );
      return `${dd}/${mm}/${yy}`;
    } );

    return {
      loading: computed( () => bonusScoresService.loading() ),
      computing: computed( () => bonusCalculatorService.computing() ),
      tableRows,
      monthlyGroupMap,
      totalPages: computed( () => meta().totalPages ),
      totalElements: computed( () => meta().totalElements ),
      pageRangeEnd: computed( () => Math.min( store.currentPage() * PAGE_SIZE, meta().totalElements ) ),
      pageNumbers: computed( () => buildPageNumbers( meta().totalPages, store.currentPage() ) ),
      selectedPiPeriod,
      projectOptions,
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

    async function reloadAll(): Promise<void> {
      await Promise.all( [
        reloadBonuses(),
        bonusScoresService.loadMonthlyGroups( store.piPeriodId() ),
      ] );
    }

    return {
      async init( piPeriodId: string | null ): Promise<void> {
        patchState( store, { piPeriodId, currentPage: 1 } );
        await reloadAll();
      },
      async selectPiPeriod( piPeriodId: string ): Promise<void> {
        patchState( store, { piPeriodId: piPeriodId || null, projectId: null, currentPage: 1 } );
        await reloadAll();
      },
      setEmployeeSearch( query: string ): void {
        patchState( store, { employeeSearch: query } );
      },
      searchEmployees( name: string ): void {
        patchState( store, { employeeSearch: name } );
      },
      filterByProject( projectId: string ): void {
        patchState( store, { projectId: projectId || null } );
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
          await reloadAll();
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
