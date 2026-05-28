import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GlobalMetric } from '@configurations/types/global-metric.types';
import { ToastService } from '@core/services/toast/toast.service';
import { AvailableMetricsService } from '@core/services/configurations/available-metrics.service';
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

@Injectable({ providedIn: 'root' })
export class GlobalMetricsService {
  public readonly metrics: Signal<readonly GlobalMetric[]>;
  public readonly loading: Signal<boolean>;

  private readonly _metrics = signal<GlobalMetric[]>([]);
  private readonly _loading = signal(false);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);
  private readonly availableMetrics = inject(AvailableMetricsService);

  constructor() {
    this.metrics = this._metrics.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public load(): void {
    this._loading.set(true);
    firstValueFrom(
      this.apollo.query<GetAllPerformanceMetricsResponse>({
        query: GET_ALL_PERFORMANCE_METRICS,
      }),
    )
      .then(({ data }) => {
        if (!data) return;
        this._metrics.set(data.allPerformanceMetrics.content.map(this.mapMetric));
      })
      .catch(() => {
        this.toast.error('Failed to load metrics.');
      })
      .finally(() => this._loading.set(false));
  }

  public async add(name: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<CreatePerformanceMetricResponse, CreatePerformanceMetricVars>({
        mutation: CREATE_PERFORMANCE_METRIC,
        variables: { input: { name } },
      }),
    );
    const created = result.data?.createPerformanceMetric;
    if (!created) throw new Error('Failed to create metric.');
    this._metrics.update((list) => [...list, this.mapMetric(created)]);
    this.availableMetrics.add({ id: created.id, name: created.name });
  }

  public updateLocalName(id: string, name: string): void {
    this._metrics.update((list) => list.map((m) => (m.id === id ? { ...m, name } : m)));
  }

  public async update(id: string, name: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>({
        mutation: UPDATE_PERFORMANCE_METRIC,
        variables: { id, input: { name } },
      }),
    );
    if (result.data?.updatePerformanceMetric) {
      const updated = this.mapMetric(result.data.updatePerformanceMetric);
      this._metrics.update((list) => list.map((m) => (m.id === id ? updated : m)));
    }
  }

  public async deactivate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<DeactivatePerformanceMetricResponse, DeactivatePerformanceMetricVars>({
        mutation: DEACTIVATE_PERFORMANCE_METRIC,
        variables: { id },
      }),
    );
    if (result.data?.deactivatePerformanceMetric) {
      const updated = this.mapMetric(result.data.deactivatePerformanceMetric);
      this._metrics.update((list) => list.map((m) => (m.id === id ? updated : m)));
    }
  }

  private mapMetric(m: { id: string; name: string; isActive: boolean }): GlobalMetric {
    return {
      id: m.id,
      name: m.name,
      status: m.isActive ? 'Active' : 'Deactivated',
    };
  }
}
