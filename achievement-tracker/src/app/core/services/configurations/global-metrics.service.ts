import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GlobalMetric } from '@core/types/configuration.types';
import { ToastService } from '@core/services/toast/toast.service';
import {
  GET_ALL_PERFORMANCE_METRICS,
  GET_PERFORMANCE_METRICS_PAGE,
} from '@graphql/queries/configuration.queries';
import {
  CREATE_PERFORMANCE_METRIC,
  UPDATE_PERFORMANCE_METRIC,
} from '@graphql/mutations/configuration.mutations';
import {
  type GetAllPerformanceMetricsResponse,
  type GetPerformanceMetricsPageResponse,
  type GetPerformanceMetricsPageVars,
  type CreatePerformanceMetricResponse,
  type UpdatePerformanceMetricResponse,
  type CreatePerformanceMetricVars,
  type UpdatePerformanceMetricVars,
} from '@core/types/configuration.types';
import type { PageMeta } from '@core/types/gql-page.types';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';

const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable({ providedIn: 'root' })
export class GlobalMetricsService {
  public readonly metrics: Signal<readonly GlobalMetric[]>;
  public readonly activeMetrics: Signal<readonly GlobalMetric[]>;
  public readonly requiredMetrics: Signal<readonly GlobalMetric[]>;
  public readonly loading: Signal<boolean>;

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly searchQuery = signal('');
  public readonly selectedStatus = signal('Active');
  public readonly tableRows = signal<GlobalMetric[]>([]);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  public readonly totalPages = computed(() => Math.max(1, this.tableMeta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.tableMeta().totalElements),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  private readonly _metrics = signal<GlobalMetric[]>([]);
  private readonly _activeMetrics = signal<GlobalMetric[]>([]);
  private readonly _requiredMetrics = signal<GlobalMetric[]>([]);
  private readonly _loading = signal(false);
  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  constructor() {
    this.metrics = this._metrics.asReadonly();
    this.activeMetrics = this._activeMetrics.asReadonly();
    this.requiredMetrics = this._requiredMetrics.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public load(): void {
    this._loading.set(true);
    firstValueFrom(
      this._apollo.query<GetAllPerformanceMetricsResponse>({
        query: GET_ALL_PERFORMANCE_METRICS,
        fetchPolicy: 'network-only',
      }),
    )
      .then(({ data }) => {
        if (!data) return;
        this._metrics.set(data.allPerformanceMetrics.content.map(this.mapMetric));
        this._activeMetrics.set(data.performanceMetrics.content.map(this.mapMetric));
        this._requiredMetrics.set(data.requiredPerformanceMetrics.map(this.mapMetric));
      })
      .catch(() => this._toast.error('Failed to load performance metrics.'))
      .finally(() => this._loading.set(false));
  }

  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetPerformanceMetricsPageResponse, GetPerformanceMetricsPageVars>({
          query: GET_PERFORMANCE_METRICS_PAGE,
          variables: {
            input: {
              search: this.searchQuery() || undefined,
              isActive: this.statusToIsActive(this.selectedStatus()),
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) return;
      this.tableRows.set(data.performanceMetricsPage.content.map((m) => this.mapMetric(m)));
      this.tableMeta.set(data.performanceMetricsPage.meta ?? EMPTY_PAGE_META);
    } catch {
      this._toast.error('Failed to load performance metrics.');
    } finally {
      this.tableLoading.set(false);
    }
  }

  public search(query: string): void {
    this.searchQuery.set(query);
    this.currentPage.set(1);
    void this.loadTablePage();
  }

  public filterByStatus(status: string): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
    void this.loadTablePage();
  }

  public goToPage(page: number): void {
    this.currentPage.set(page);
    void this.loadTablePage();
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    void this.loadTablePage();
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    void this.loadTablePage();
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    void this.loadTablePage();
  }

  private statusToIsActive(status: string): boolean | undefined {
    if (status === 'Active') return true;
    if (status === 'Deactivated') return false;
    return undefined;
  }

  public async add(name: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<CreatePerformanceMetricResponse, CreatePerformanceMetricVars>({
        mutation: CREATE_PERFORMANCE_METRIC,
        variables: { input: { name } },
      }),
    );
    const created = result.data?.createPerformanceMetric;
    if (!created) throw new Error('Failed to create metric.');
    this._metrics.update((list) => [...list, this.mapMetric(created)]);
    void this.loadTablePage();
  }

  public updateLocalName(id: string, name: string): void {
    this._metrics.update((list) => list.map((m) => (m.id === id ? { ...m, name } : m)));
    this.tableRows.update((list) => list.map((m) => (m.id === id ? { ...m, name } : m)));
  }

  public async update(id: string, name: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>({
        mutation: UPDATE_PERFORMANCE_METRIC,
        variables: { id, input: { name } },
      }),
    );
    if (result.data?.updatePerformanceMetric) {
      const updated = this.mapMetric(result.data.updatePerformanceMetric);
      this._metrics.update((list) => list.map((m) => (m.id === id ? updated : m)));
      this.tableRows.update((list) => list.map((m) => (m.id === id ? updated : m)));
    }
  }

  public async deactivate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>({
        mutation: UPDATE_PERFORMANCE_METRIC,
        variables: { id, input: { isActive: false } },
      }),
    );
    if (result.data?.updatePerformanceMetric) {
      const updated = this.mapMetric(result.data.updatePerformanceMetric);
      this._metrics.update((list) => list.map((m) => (m.id === id ? updated : m)));
      this.tableRows.update((list) => list.map((m) => (m.id === id ? updated : m)));
    }
  }

  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdatePerformanceMetricResponse, UpdatePerformanceMetricVars>({
        mutation: UPDATE_PERFORMANCE_METRIC,
        variables: { id, input: { isActive: true } },
      }),
    );
    if (result.data?.updatePerformanceMetric) {
      const updated = this.mapMetric(result.data.updatePerformanceMetric);
      this._metrics.update((list) => list.map((m) => (m.id === id ? updated : m)));
      this.tableRows.update((list) => list.map((m) => (m.id === id ? updated : m)));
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
