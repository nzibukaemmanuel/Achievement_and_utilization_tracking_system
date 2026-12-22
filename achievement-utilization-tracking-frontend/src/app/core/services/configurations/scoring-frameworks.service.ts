import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { FrameworkStatus } from '@core/enums/framework-status.enum';
import { CombinedGraphQLErrors } from '@apollo/client';
import { firstValueFrom } from 'rxjs';
import {
  MetricWeightInput,
  ScoringFramework,
  ScoringFrameworkDetail,
  FrameworkMetricRow,
} from '@core/types/configuration.types';
import {
  GET_SCORING_FRAMEWORKS,
  GET_SCORING_FRAMEWORK,
  GET_SCORING_FRAMEWORK_METRICS,
  GET_PI_CODES,
  GET_PI_FRAMEWORK_IDS,
} from '@graphql/queries/configuration.queries';
import {
  CREATE_SCORING_FRAMEWORK,
  DELETE_SCORING_FRAMEWORK,
  ACTIVATE_SCORING_FRAMEWORK,
  DEACTIVATE_SCORING_FRAMEWORK,
  UPDATE_SCORING_FRAMEWORK,
} from '@graphql/mutations/configuration.mutations';
import {
  type GetScoringFrameworksResponse,
  type GetScoringFrameworksVars,
  type GetScoringFrameworkResponse,
  type GetScoringFrameworkMetricsResponse,
  type GetPiCodesResponse,
  type GetPiCodesVars,
  type GetPiFrameworkIdsResponse,
  type GqlMetricConfiguration,
  type CreateScoringFrameworkResponse,
  type DeleteScoringFrameworkResponse,
  type ActivateScoringFrameworkResponse,
  type DeactivateScoringFrameworkResponse,
  type UpdateScoringFrameworkResponse,
  type UpdateScoringFrameworkVars,
  type CreateScoringFrameworkVars,
  type GqlScoringFramework,
} from '@core/types/configuration.types';
import { GqlWithId, PageMeta } from '@core/types/gql-page.types';
import { PiStatus } from '@core/types/pi.types';
import { buildPageNumbers, MAX_PAGE_SIZE, PAGE_SIZE } from '@helpers/pagination.utils';

const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

/** Newest first by creation date, which an edit never changes, with the id as a final tie-break. */
function sortByStableOrder(frameworks: GqlScoringFramework[]): GqlScoringFramework[] {
  return [...frameworks].sort(
    (a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.id.localeCompare(b.id),
  );
}

@Injectable({ providedIn: 'root' })
export class ScoringFrameworksService {
  public readonly frameworks: Signal<ScoringFramework[]>;
  /**
   * The PI codes each framework is attached to, by framework id. A framework missing from the map
   * is attached to no PI. It is null until loaded, or when it could not be read.
   */
  public readonly usage = signal<Record<string, string[]> | null>(null);
  /**
   * Like `usage`, but only the PIs that are not completed. The backend refuses to deactivate a
   * framework while it is in one of these.
   */
  public readonly unfinishedPiUsage = signal<Record<string, string[]> | null>(null);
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

  private readonly _tableSource = signal<ScoringFramework[]>([]);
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

  /**
   * Reloads the table. The backend orders pages by last update, so an edited framework would hop to
   * the first page; every page is fetched and ordered by creation date here so rows keep their place.
   */
  public async loadTablePage(): Promise<void> {
    this.tableLoading.set(true);
    try {
      const fetchPage = async (page: number) => {
        const { data } = await firstValueFrom(
          this._apollo.query<GetScoringFrameworksResponse, GetScoringFrameworksVars>({
            query: GET_SCORING_FRAMEWORKS,
            variables: { page: { page, pageSize: MAX_PAGE_SIZE } },
            fetchPolicy: 'network-only',
            context: { silentForbidden: true },
          }),
        );
        return data?.scoringFrameworks;
      };
      const first = await fetchPage(0);
      if (!first) return;
      const rest = await Promise.all(
        Array.from({ length: Math.max((first.meta?.totalPages ?? 1) - 1, 0) }, (_, i) =>
          fetchPage(i + 1),
        ),
      );
      const all = [first, ...rest].flatMap((page) => page?.content ?? []);
      this._tableSource.set(sortByStableOrder(all).map((f) => this.mapFramework(f)));
      this._applyTablePage();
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
    this._applyTablePage();
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    this._applyTablePage();
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    this._applyTablePage();
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this._applyTablePage();
  }

  /** Shows the current page of the loaded, stably ordered frameworks. */
  private _applyTablePage(): void {
    const all = this._tableSource();
    const size = this.pageSize();
    const totalPages = Math.max(1, Math.ceil(all.length / size));
    const page = Math.min(this.currentPage(), totalPages);
    if (page !== this.currentPage()) this.currentPage.set(page);
    this.tableRows.set(all.slice((page - 1) * size, page * size));
    this.tableMeta.set({ totalElements: all.length, totalPages, currentPage: page - 1 });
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

  /** `silent` suppresses the global not-found toast, for lookups made in the background. */
  public async getById(id: string, silent = false): Promise<ScoringFrameworkDetail> {
    const [{ data }, piCodes] = await Promise.all([
      firstValueFrom(
        this._apollo.query<GetScoringFrameworkResponse, GqlWithId>({
          query: GET_SCORING_FRAMEWORK,
          variables: { id },
          fetchPolicy: 'network-only',
          ...(silent ? { context: { silentNotFound: true } } : {}),
        }),
      ),
      this.loadPiCodes(id),
    ]);
    const gql = data!.scoringFramework;
    return {
      id: gql.id,
      name: gql.name,
      status: this.statusOf(gql),
      metrics: this.mapMetricRows(gql.metricConfigurations),
      piCodes,
    };
  }

  /**
   * A framework's metrics and weights, without its PI codes. Use this instead of getById wherever
   * the PI codes are not needed: it does not depend on the backend resolving `piPeriods`.
   * `silent` suppresses the global not-found toast, for lookups made in the background.
   */
  public async getMetrics(id: string, silent = false): Promise<FrameworkMetricRow[]> {
    const { data } = await firstValueFrom(
      this._apollo.query<GetScoringFrameworkMetricsResponse, GqlWithId>({
        query: GET_SCORING_FRAMEWORK_METRICS,
        variables: { id },
        fetchPolicy: 'network-only',
        ...(silent ? { context: { silentNotFound: true } } : {}),
      }),
    );
    return this.mapMetricRows(data!.scoringFramework.metricConfigurations);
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

  /** Activates a framework. Other active frameworks stay active, and no PI is needed. */
  public async activate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<ActivateScoringFrameworkResponse, GqlWithId>({
        mutation: ACTIVATE_SCORING_FRAMEWORK,
        variables: { id },
      }),
    );
    if (result.data?.activateScoringFramework) {
      const updated = this.mapFramework(result.data.activateScoringFramework);
      const replaceUpdated = (f: ScoringFramework) => (f.id === id ? updated : f);
      this._frameworks.update((list) => list.map(replaceUpdated));
      this.tableRows.update((list) => list.map(replaceUpdated));
    }
  }

  /** Deactivates a framework so it is no longer offered for new Program Increments. */
  public async deactivate(id: string): Promise<void> {
    const result = await firstValueFrom(
      this._apollo.mutate<DeactivateScoringFrameworkResponse, GqlWithId>({
        mutation: DEACTIVATE_SCORING_FRAMEWORK,
        variables: { id },
      }),
    );
    if (result.data?.deactivateScoringFramework) {
      const updated = this.mapFramework(result.data.deactivateScoringFramework);
      const replaceUpdated = (f: ScoringFramework) => (f.id === id ? updated : f);
      this._frameworks.update((list) => list.map(replaceUpdated));
      this.tableRows.update((list) => list.map(replaceUpdated));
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

  /**
   * Reads which PIs use which frameworks: the PI list, then each PI's frameworks. Returns the map,
   * or null when it cannot be read (it is not reported to the user).
   */
  public async loadUsage(): Promise<Record<string, string[]> | null> {
    const silent = { silentNetworkError: true, silentForbidden: true, silentNotFound: true };
    try {
      const pis = await this.loadAllPiCodes(silent);
      const perPi = await Promise.all(
        pis.map(async (pi) => {
          const result = await firstValueFrom(
            this._apollo.query<GetPiFrameworkIdsResponse, GqlWithId>({
              query: GET_PI_FRAMEWORK_IDS,
              variables: { id: pi.id },
              fetchPolicy: 'network-only',
              context: silent,
            }),
          );
          return {
            code: pi.code,
            completed: pi.status === 'COMPLETED',
            ids: (result.data?.piPeriod?.scoringFrameworks ?? []).map((f) => f.id),
          };
        }),
      );
      const usage: Record<string, string[]> = {};
      const unfinished: Record<string, string[]> = {};
      for (const { code, completed, ids } of perPi) {
        for (const id of ids) {
          usage[id] ??= [];
          usage[id].push(code);
          if (!completed) {
            unfinished[id] ??= [];
            unfinished[id].push(code);
          }
        }
      }
      this.usage.set(usage);
      this.unfinishedPiUsage.set(unfinished);
      return usage;
    } catch {
      this.usage.set(null);
      this.unfinishedPiUsage.set(null);
      return null;
    }
  }

  /** Walks every page of the PI list, so usage is complete however many PIs exist. */
  private async loadAllPiCodes(
    context: Record<string, boolean>,
  ): Promise<{ id: string; code: string; status?: PiStatus }[]> {
    const fetchPage = async (page: number) => {
      const { data } = await firstValueFrom(
        this._apollo.query<GetPiCodesResponse, GetPiCodesVars>({
          query: GET_PI_CODES,
          variables: { input: { page: { page, pageSize: MAX_PAGE_SIZE } } },
          fetchPolicy: 'network-only',
          context,
        }),
      );
      return data?.piPeriods;
    };
    // The first page tells us how many pages there are; the rest are then fetched together.
    const first = await fetchPage(0);
    const totalPages = first?.meta?.totalPages ?? 1;
    const rest = await Promise.all(
      Array.from({ length: Math.max(totalPages - 1, 0) }, (_, i) => fetchPage(i + 1)),
    );
    return [first, ...rest].flatMap((page) => page?.content ?? []);
  }

  /**
   * The PI codes the framework is attached to, or null when they cannot be read. They come from the
   * usage map (the framework's own `piPeriods` field fails on the backend), which is loaded once and
   * reused, so a failure here must not fail the framework itself.
   */
  private async loadPiCodes(id: string): Promise<string[] | null> {
    const usage = this.usage() ?? (await this.loadUsage());
    return usage === null ? null : (usage[id] ?? []);
  }

  private mapMetricRows(
    configs: readonly GqlMetricConfiguration[] | undefined,
  ): FrameworkMetricRow[] {
    return (configs ?? []).map((mc) => ({
      id: mc.metric.id,
      configId: mc.id,
      name: mc.metric.name,
      weight: mc.weight,
    }));
  }

  private statusOf(gql: GqlScoringFramework): ScoringFramework['status'] {
    return gql.isActive ? FrameworkStatus.Active : FrameworkStatus.Deactivated;
  }

  private mapFramework(gql: GqlScoringFramework): ScoringFramework {
    const weights: Record<string, number> = {};
    for (const mc of gql.metricConfigurations ?? []) {
      weights[mc.metric.id] = mc.weight;
    }
    return {
      id: gql.id,
      name: gql.name,
      status: this.statusOf(gql),
      createdAt: gql.createdAt ? this.formatDate(new Date(gql.createdAt)) : '',
      createdBy: gql.createdBy?.fullName ?? '',
      weights,
    };
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
