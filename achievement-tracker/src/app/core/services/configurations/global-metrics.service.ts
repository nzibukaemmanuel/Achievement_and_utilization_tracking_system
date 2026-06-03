import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GlobalMetric } from '@core/types/configuration.types';
import { ToastService } from '@core/services/toast/toast.service';
import { GET_ALL_PERFORMANCE_METRICS } from '@graphql/configurations/configuration.queries';
import {
  CREATE_PERFORMANCE_METRIC,
  UPDATE_PERFORMANCE_METRIC,
} from '@graphql/configurations/configuration.mutations';
import {
  type GetAllPerformanceMetricsResponse,
  type CreatePerformanceMetricResponse,
  type UpdatePerformanceMetricResponse,
  type CreatePerformanceMetricVars,
  type UpdatePerformanceMetricVars,
} from '@core/types/configuration.types';

@Injectable({ providedIn: 'root' })
export class GlobalMetricsService {
  public readonly metrics: Signal<readonly GlobalMetric[]>;
  public readonly loading: Signal<boolean>;

  private readonly _metrics = signal<GlobalMetric[]>([]);
  private readonly _loading = signal(false);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(ToastService);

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
      this.apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>({
        mutation: UPDATE_PERFORMANCE_METRIC,
        variables: { id, input: { isActive: false } },
      }),
    );
    if (result.data?.updatePerformanceMetric) {
      const updated = this.mapMetric(result.data.updatePerformanceMetric);
      this._metrics.update((list) => list.map((m) => (m.id === id ? updated : m)));
    }
  }

  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this.apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>({
        mutation: UPDATE_PERFORMANCE_METRIC,
        variables: { id, input: { isActive: true } },
      }),
    );
    if (result.data?.updatePerformanceMetric) {
      const updated = this.mapMetric(result.data.updatePerformanceMetric);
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
