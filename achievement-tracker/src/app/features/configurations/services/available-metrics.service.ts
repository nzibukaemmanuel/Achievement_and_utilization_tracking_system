import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { AvailableMetric } from '@configurations/types/metric.types';
import { type GetAllPerformanceMetricsResponse } from '@configurations/types/performance-metrics.models';
import { GET_ALL_PERFORMANCE_METRICS } from '@configurations/graphql/performance-metrics.operations';

@Injectable( { providedIn: 'root' } )
export class AvailableMetricsService {
  public readonly metrics: Signal<readonly Readonly<AvailableMetric>[]>;

  private readonly _metrics = signal<readonly Readonly<AvailableMetric>[]>( [] );
  private readonly apollo = inject( Apollo );
  private readonly channel = new BroadcastChannel( 'auts-metrics' );

  constructor() {
    this.metrics = this._metrics.asReadonly();
    this.load();

    this.channel.onmessage = ( { data }: MessageEvent<AvailableMetric> ) => {
      this._metrics.update( ( current ) => {
        if ( current.some( ( m ) => m.id === data.id ) ) return current;
        return [ ...current, data ];
      } );
    };
  }

  public add( metric: AvailableMetric ): void {
    this._metrics.update( ( current ) => [ ...current, metric ] );
    this.channel.postMessage( metric );
  }

  private load(): void {
    firstValueFrom(
      this.apollo.query<GetAllPerformanceMetricsResponse>( {
        query: GET_ALL_PERFORMANCE_METRICS,
      } ),
    )
      .then( ( { data } ) => {
        if ( !data ) return;
        this._metrics.set(
          data.allPerformanceMetrics.content.map( ( m ) => ( { id: m.id, name: m.name } ) ),
        );
      } )
      .catch( () => {
        // silently keep empty list — GlobalMetricsPage will surface errors
      } );
  }
}
