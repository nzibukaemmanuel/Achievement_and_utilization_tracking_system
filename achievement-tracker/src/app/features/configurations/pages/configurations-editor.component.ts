import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CheckboxDropdownComponent } from '@shared/components/checkbox-dropdown/checkbox-dropdown.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { MetricsTableComponent } from '@configurations/components/metrics-table/metrics-table.component';
import { PerformanceMetric } from '@configurations/configurations.interfaces';
import { ScoringFrameworksService } from '@configurations/services/scoring-frameworks.service';
import { AvailableMetricsService } from '@configurations/services/available-metrics.service';
import { DEFAULT_METRIC_WEIGHT } from '@configurations/data/metrics.data';
import { ToastService } from '@core/services/toast.service';
import { roundWeight } from '@shared/utils/math.utils';
import { usePagination } from '@shared/utils/pagination.utils';
import { validateFrameworkName } from '@shared/utils/validators.utils';

@Component( {
  selector: 'auts-configurations-editor',
  imports: [
    ButtonComponent,
    CheckboxDropdownComponent,
    PaginationComponent,
    BreadcrumbComponent,
    AddModalComponent,
    ConfirmDeleteModalComponent,
    MetricsTableComponent,
  ],
  templateUrl: './configurations-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class ConfigurationsEditorComponent {
  public readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Scoring Framework', routerLink: '/configurations' },
    { label: 'Create Framework' },
  ];

  public readonly metrics = signal<readonly Readonly<PerformanceMetric>[]>( [] );
  public readonly hasAttemptedSave = signal( false );
  public readonly offendingMetricId = signal<string | null>( null );
  public readonly pendingDeleteId = signal<string | null>( null );
  public readonly showSaveModal = signal( false );

  public readonly totalWeight = computed( () => {
    const sum = this.metrics().reduce( ( acc, metric ) => acc + metric.weight, 0 );
    return roundWeight( sum );
  } );

  public readonly pagination = usePagination(
    computed( () => [ ...this.metrics() ] ),
    6,
  );

  public readonly availableToAdd = inject( AvailableMetricsService ).metrics;

  /** Passed to the checkbox dropdown as the pre-selected state when it opens. */
  public readonly currentMetricIds = computed( () => new Set( this.metrics().map( ( m ) => m.id ) ) );

  public readonly validateFrameworkName = validateFrameworkName;

  private readonly frameworksService = inject( ScoringFrameworksService );
  private readonly toast = inject( ToastService );
  private _metricsInitialized = false;

  constructor() {
    effect( () => {
      const available = this.availableToAdd();

      if ( available.length > 0 && !this._metricsInitialized ) {
        untracked( () => {
          this._metricsInitialized = true;
          this.metrics.set( available.map( ( m ) => ( { ...m, weight: DEFAULT_METRIC_WEIGHT } ) ) );
          this.pagination.reset();
        } );
      }
    } );
  }

  public onMetricsApplied( ids: Set<string> ): void {
    const existingById = new Map( this.metrics().map( ( m ) => [ m.id, m ] ) );
    const next: PerformanceMetric[] = [];
    for ( const available of this.availableToAdd() ) {
      if ( !ids.has( available.id ) ) continue;
      // Preserve existing weight if already in the table, otherwise use default.
      next.push( existingById.get( available.id ) ?? { ...available, weight: DEFAULT_METRIC_WEIGHT } );
    }
    this.metrics.set( next );
    this.pagination.reset();
  }

  public deleteMetric( id: string ): void {
    this.metrics.update( ( current ) => current.filter( ( metric ) => metric.id !== id ) );
    this.pagination.reset();
  }

  public confirmDelete(): void {
    const id = this.pendingDeleteId();
    if ( id ) {
      this.deleteMetric( id );
      this.toast.success( 'Metric deleted successfully' );
    }
    this.pendingDeleteId.set( null );
  }

  public onWeightChange( id: string, event: Event ): void {
    const target = event.target as HTMLInputElement;
    const parsed = Number( target.value );
    const weight = Number.isFinite( parsed ) && parsed >= 0 ? parsed : 0;
    this.metrics.update( ( current ) =>
      current.map( ( metric ) => ( metric.id === id ? { ...metric, weight } : metric ) ),
    );
  }

  public saveConfiguration(): void {
    this.hasAttemptedSave.set( true );

    if ( this.metrics().length === 0 ) {
      this.toast.error( 'Add at least one metric before saving.' );
      return;
    }

    const total = this.totalWeight();

    if ( total !== 1 ) {
      if ( total > 1 ) {
        let running = 0;
        let culprit: string | null = null;
        for ( const metric of this.metrics() ) {
          running = roundWeight( running + metric.weight );
          if ( running > 1 ) {
            culprit = metric.id;
            break;
          }
        }
        this.offendingMetricId.set( culprit );
      } else {
        this.offendingMetricId.set( null );
      }
      this.toast.error( `Weights must sum to 1.00 — current total is ${total}.` );
      return;
    }

    this.offendingMetricId.set( null );
    this.showSaveModal.set( true );
  }

  public async onSaveConfirmed( name: string ): Promise<void> {
    const weights: Record<string, number> = {};
    for ( const metric of this.metrics() ) {
      weights[ metric.id ] = metric.weight;
    }

    try {
      await this.frameworksService.add( name, weights );
      this.showSaveModal.set( false );
      this.hasAttemptedSave.set( false );
      this.offendingMetricId.set( null );
      this.toast.success( 'Framework saved successfully' );
    } catch {
      this.toast.error( 'Failed to save framework.' );
    }
  }
}
