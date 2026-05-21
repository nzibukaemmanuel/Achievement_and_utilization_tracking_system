import { Injectable, Signal, signal } from '@angular/core';
import { AvailableMetric } from '@configurations/types/metric.types';
import { AVAILABLE_METRICS } from '@configurations/data/metrics.data';

@Injectable({ providedIn: 'root' })
export class AvailableMetricsService {
  public readonly metrics: Signal<readonly Readonly<AvailableMetric>[]>;

  private readonly _metrics = signal<readonly Readonly<AvailableMetric>[]>(AVAILABLE_METRICS);

  constructor() {
    this.metrics = this._metrics.asReadonly();
  }

  public add(metric: AvailableMetric): void {
    this._metrics.update((current) => [...current, metric]);
  }
}
