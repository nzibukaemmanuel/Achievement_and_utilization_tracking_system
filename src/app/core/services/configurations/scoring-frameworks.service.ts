import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { CombinedGraphQLErrors } from '@apollo/client';
import { firstValueFrom } from 'rxjs';
import {
  MetricWeightInput,
  ScoringFramework,
  ScoringFrameworkDetail,
} from '@core/types/configuration.types';
import {
  GET_SCORING_FRAMEWORKS,
  GET_SCORING_FRAMEWORK,
} from '@graphql/queries/configuration.queries';
import {
  CREATE_SCORING_FRAMEWORK,
  DELETE_SCORING_FRAMEWORK,
  ACTIVATE_SCORING_FRAMEWORK,
  UPDATE_SCORING_FRAMEWORK,
} from '@graphql/mutations/configuration.mutations';
import {
  type GetScoringFrameworksResponse,
  type GetScoringFrameworksVars,
  type GetScoringFrameworkResponse,
  type CreateScoringFrameworkResponse,
  type DeleteScoringFrameworkResponse,
  type ActivateScoringFrameworkResponse,
  type UpdateScoringFrameworkResponse,
  type UpdateScoringFrameworkVars,
  type CreateScoringFrameworkVars,
  type GqlScoringFramework,
} from '@core/types/configuration.types';
import { GqlWithId, PageMeta } from '@core/types/gql-page.types';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';

const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable({ providedIn: 'root' })
export class ScoringFrameworksService {
  public readonly frameworks: Signal<ScoringFramework[]>;
  public readonly loading: Signal<boolean>;

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableRows = signal<ScoringFramework[]>([]);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  public readonly totalPages = computed(() => Math.max(1, this.tableMeta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.tableMeta().totalElements),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  private readonly _frameworks = signal<ScoringFramework[]>([]);
  private readonly _loading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _apollo = inject(Apollo);

  constructor() {
    this.frameworks = this._frameworks.asReadonly();
    this.loading = this._loading.asReadonly();
    this.load();
  }

  public loadIfNeeded(): void {
    if (this._hasLoaded()) return;
    this.load();
  }

  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetScoringFrameworksResponse, GetScoringFrameworksVars>({
          query: GET_SCORING_FRAMEWORKS,
          variables: { page: { page: this.currentPage() - 1, pageSize: this.pageSize() } },
          fetchPolicy: 'network-only',
          context: { silentForbidden: true },
        }),
      );
      if (!data) return;
      this.tableRows.set(data.scoringFrameworks.content.map((f) => this.mapFramework(f)));
      this.tableMeta.set(data.scoringFrameworks.meta ?? EMPTY_PAGE_META);
    } catch (error: unknown) {
      if (
        CombinedGraphQLErrors.is(error) &&
        error.errors[0]?.extensions?.['classification'] === 'FORBIDDEN'
      ) {
        return;
      }
    } finally {
      this.tableLoading.set(false);
    }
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

  public load(): void {
    this._loading.set(true);
    firstValueFrom(
      this._apollo.query<GetScoringFrameworksResponse>({
        query: GET_SCORING_FRAMEWORKS,
        variables: { page: { page: 0, pageSize: 1000, sortBy: 'isActive', sortDirection: 'DESC' } },
        fetchPolicy: 'network-only',
        context: { silentForbidden: true },
      }),
    )
      .then(({ data }) => {
        if (!data) return;
        this._frameworks.set(data.scoringFrameworks.content.map((f) => this.mapFramework(f)));
      })
      .catch((error: unknown) => {
        if (
          CombinedGraphQLErrors.is(error) &&
          error.errors[0]?.extensions?.['classification'] === 'FORBIDDEN'
        ) {
          return;
        }
      })
      .finally(() => {
        this._loading.set(false);
        this._hasLoaded.set(true);
      });
  }

  public async add(name: string, weights: ScoringFramework['weights']): Promise<void> {
    const metrics = Object.entries(weights).map(([metricId, weight]) => ({
      metricId,
      weight,
    }));

    const result = await firstValueFrom(
      this._apollo.mutate<CreateScoringFrameworkResponse, CreateScoringFrameworkVars>({
        mutation: CREATE_SCORING_FRAMEWORK,
        variables: { input: { name, metrics } },
      }),
    );

    if (!result.data?.createScoringFramework) {
      throw new Error('Failed to create scoring framework.');
    }

    this._frameworks.update((list) => [
      ...list,
      this.mapFramework(result.data!.createScoringFramework),
    ]);
    void this.loadTablePage();
  }

  public async getById(id: string): Promise<ScoringFrameworkDetail> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetScoringFrameworkResponse, GqlWithId>({
        query: GET_SCORING_FRAMEWORK,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    const gql = data!.scoringFramework;
    return {
      id: gql.id,
      name: gql.name,
      status: gql.isActive ? 'Active' : 'Deactivated',
      metrics: (gql.metricConfigurations ?? []).map((mc) => ({
        id: mc.metric.id,
        configId: mc.id,
        name: mc.metric.name,
        weight: mc.weight,
      })),
      piCodes: (gql.piPeriods ?? []).map((p) => p.code),
    };
  }

  public async update(id: string, name: string, metrics: MetricWeightInput[]): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<UpdateScoringFrameworkResponse, UpdateScoringFrameworkVars>({
        mutation: UPDATE_SCORING_FRAMEWORK,
        variables: { id, input: { name, metrics } },
      }),
    );
    if (result.data?.updateScoringFramework) {
      const updated = this.mapFramework(result.data.updateScoringFramework);
      this._frameworks.update((list) => list.map((f) => (f.id === id ? updated : f)));
      this.tableRows.update((list) => list.map((f) => (f.id === id ? updated : f)));
    }
  }

  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<ActivateScoringFrameworkResponse, GqlWithId>({
        mutation: ACTIVATE_SCORING_FRAMEWORK,
        variables: { id },
      }),
    );
    if (result.data?.activateScoringFramework) {
      const updated = this.mapFramework(result.data.activateScoringFramework);
      const deactivateOthers = (f: ScoringFramework) => {
        if (f.id === id) return updated;
        if (f.status === 'Active') return { ...f, status: 'Deactivated' as const };
        return f;
      };
      this._frameworks.update((list) => list.map(deactivateOthers));
      this.tableRows.update((list) => list.map(deactivateOthers));
    }
  }

  public async delete(id: string): Promise<void> {
    await firstValueFrom(
      this._apollo.mutate<DeleteScoringFrameworkResponse, GqlWithId>({
        mutation: DELETE_SCORING_FRAMEWORK,
        variables: { id },
      }),
    );
    this._frameworks.update((list) => list.filter((f) => f.id !== id));
    void this.loadTablePage();
  }

  private mapFramework(gql: GqlScoringFramework): ScoringFramework {
    const weights: Record<string, number> = {};
    for (const mc of gql.metricConfigurations ?? []) {
      weights[mc.metric.id] = mc.weight;
    }
    return {
      id: gql.id,
      name: gql.name,
      status: gql.isActive ? 'Active' : 'Deactivated',
      createdAt: gql.createdAt ? this.formatDate(new Date(gql.createdAt)) : '',
      createdBy: gql.createdBy?.fullName ?? '',
      weights,
    };
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
