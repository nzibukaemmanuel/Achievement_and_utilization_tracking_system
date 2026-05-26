import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { TableComponent } from '@shared/components/table/table.component';
import { TableColumn, TableRowAction, TableStatusConfig } from '@shared/types/table.types';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { GlobalMetricsFilterComponent } from '@configurations/components/global-metrics-filter/global-metrics-filter.component';
import { GlobalMetric } from '@configurations/types/global-metric.types';
import { AvailableMetricsService } from '@configurations/services/available-metrics.service';
import { ToastService } from '@core/services/toast.service';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { usePagination } from '@shared/utils/pagination.utils';
import { validateMetricName } from '@shared/utils/validators.utils';
import {
  GET_ALL_PERFORMANCE_METRICS,
  CREATE_PERFORMANCE_METRIC,
  UPDATE_PERFORMANCE_METRIC,
  DEACTIVATE_PERFORMANCE_METRIC,
} from '@configurations/graphql/performance-metrics.operations';
import {
  type GetAllPerformanceMetricsResponse,
  type CreatePerformanceMetricResponse,
  type UpdatePerformanceMetricResponse,
  type DeactivatePerformanceMetricResponse,
  type CreatePerformanceMetricVars,
  type UpdatePerformanceMetricVars,
  type DeactivatePerformanceMetricVars,
} from '@configurations/types/performance-metrics.models';

@Component( {
  selector: 'auts-global-metrics-page',
  imports: [
    ButtonComponent,
    PaginationComponent,
    SearchBarComponent,
    BreadcrumbComponent,
    TableComponent,
    EmptyStateComponent,
    SpinnerComponent,
    GlobalMetricsFilterComponent,
    AddModalComponent,
  ],
  templateUrl: './global-metrics-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class GlobalMetricsPageComponent {
  protected readonly metrics = signal<GlobalMetric[]>( [] );
  protected readonly loading = signal( false );
  protected readonly searchQuery = signal( '' );
  protected readonly selectedStatus = signal( '' );
  protected readonly editingRowId = signal<string | null>( null );
  protected readonly openMenuId = signal<string | null>( null );
  protected readonly showAddModal = signal( false );

  protected readonly filteredMetrics = computed( () => {
    const query = this.searchQuery().toLowerCase().trim();
    const status = this.selectedStatus();
    return this.metrics().filter( ( m ) => {
      const matchesSearch = !query || m.name.toLowerCase().includes( query );
      const matchesStatus = !status || status === 'all' || m.status === status;
      return matchesSearch && matchesStatus;
    } );
  } );

  protected readonly pagination = usePagination( this.filteredMetrics, 6 );

  protected readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Configurations', routerLink: '/configurations' },
    { label: 'Global Metrics' },
  ];

  protected readonly statusOptions = [
    { value: '', label: 'All' },
    { value: 'Active', label: 'Active' },
    { value: 'Deactivated', label: 'Deactivated' },
  ] as const;

  protected readonly columns: TableColumn<GlobalMetric>[] = [
    { header: 'Performance Metrics', cell: ( m ) => m.name, editable: true },
  ];

  protected readonly statusConfig: TableStatusConfig<GlobalMetric> = {
    value: ( m ) => m.status,
    activeValue: 'Active',
    activeClasses: 'border-green-200 bg-green-50 text-green-800',
    inactiveClasses: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
  };

  protected readonly rowActions: TableRowAction<GlobalMetric>[] = [
    {
      label: 'Deactivate',
      handler: ( m ) => this.deactivateMetric( m.id ),
      show: ( m ) => m.status === 'Active',
    },
  ];

  protected readonly validateMetricName = validateMetricName;

  private readonly apollo = inject( Apollo );
  private readonly availableMetricsService = inject( AvailableMetricsService );
  private readonly toast = inject( ToastService );

  constructor() {
    this.loadMetrics();
  }

  @HostListener( 'document:click', [ '$event' ] )
  protected onDocumentClick( event: Event ): void {
    if ( !( event.target as HTMLElement ).closest( '[data-dropdown]' ) ) {
      this.openMenuId.set( null );
    }
  }

  protected onSearch( value: string ): void {
    this.searchQuery.set( value );
    this.pagination.reset();
  }

  protected onStatusFilter( value: string ): void {
    this.selectedStatus.set( value );
    this.pagination.reset();
  }

  protected createMetric(): void {
    this.showAddModal.set( true );
  }

  protected async onAddMetric( name: string ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<CreatePerformanceMetricResponse, CreatePerformanceMetricVars>( {
          mutation: CREATE_PERFORMANCE_METRIC,
          variables: { input: { name } },
        } ),
      );
      const created = result.data?.createPerformanceMetric;
      if ( created ) {
        const metric = this.mapMetric( created );
        this.metrics.update( ( list ) => [ ...list, metric ] );
        this.availableMetricsService.add( { id: created.id, name: created.name } );
        this.toast.success( 'Metric created successfully' );
      }
    } catch {
      this.toast.error( 'Failed to create metric.' );
    } finally {
      this.showAddModal.set( false );
    }
  }

  protected async commitMetric(): Promise<void> {
    const id = this.editingRowId();
    if ( !id ) return;
    const metric = this.metrics().find( ( m ) => m.id === id );
    if ( !metric ) return;
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>( {
          mutation: UPDATE_PERFORMANCE_METRIC,
          variables: { id, input: { name: metric.name } },
        } ),
      );
      if ( result.data?.updatePerformanceMetric ) {
        const updated = this.mapMetric( result.data.updatePerformanceMetric );
        this.metrics.update( ( list ) => list.map( ( m ) => ( m.id === id ? updated : m ) ) );
      }
      this.toast.success( 'Metric updated successfully' );
    } catch {
      this.toast.error( 'Failed to update metric.' );
    } finally {
      this.editingRowId.set( null );
    }
  }

  protected updateMetricName( id: string, value: string ): void {
    this.metrics.update( ( list ) => list.map( ( m ) => ( m.id === id ? { ...m, name: value } : m ) ) );
  }

  protected toggleMenu( metricId: string ): void {
    this.openMenuId.set( this.openMenuId() === metricId ? null : metricId );
  }

  protected closeMenu(): void {
    this.openMenuId.set( null );
  }

  private loadMetrics(): void {
    this.loading.set( true );
    firstValueFrom(
      this.apollo.query<GetAllPerformanceMetricsResponse>( {
        query: GET_ALL_PERFORMANCE_METRICS,
      } ),
    )
      .then( ( { data } ) => {
        if ( !data ) return;
        this.metrics.set( data.allPerformanceMetrics.content.map( this.mapMetric ) );
      } )
      .catch( () => {
        this.toast.error( 'Failed to load metrics.' );
      } )
      .finally( () => this.loading.set( false ) );
  }

  private async deactivateMetric( id: string ): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate<DeactivatePerformanceMetricResponse, DeactivatePerformanceMetricVars>( {
          mutation: DEACTIVATE_PERFORMANCE_METRIC,
          variables: { id },
        } ),
      );
      if ( result.data?.deactivatePerformanceMetric ) {
        const updated = this.mapMetric( result.data.deactivatePerformanceMetric );
        this.metrics.update( ( list ) => list.map( ( m ) => ( m.id === id ? updated : m ) ) );
      }
    } catch {
      this.toast.error( 'Failed to deactivate metric.' );
    }
  }

  private mapMetric( m: { id: string; name: string; isActive: boolean } ): GlobalMetric {
    return {
      id: m.id,
      name: m.name,
      status: m.isActive ? 'Active' : 'Deactivated',
    };
  }
}
