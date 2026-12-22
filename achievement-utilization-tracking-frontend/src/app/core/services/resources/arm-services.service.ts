import { formatDate } from '@angular/common';
import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import {
  buildStabilityDashboardUrl,
  stabilityDashboardBaseUrl,
} from '@helpers/stability-dashboard.utils';
import { environment } from '@environments/environment';
import { GET_ARM_SERVICES } from '@graphql/queries/arm-service.queries';
import { GET_PI_PERIODS } from '@graphql/queries/resource.queries';
import { SYNC_ARM_SERVICES } from '@graphql/mutations/arm-service.mutations';
import type {
  ArmDashboardLink,
  ArmService,
  GetArmServicesResponse,
  GqlArmService,
  SyncArmServicesResponse,
} from '@core/types/arm-service.types';
import type { FilterOption } from '@core/types/filter-option.types';
import type { PageMeta } from '@core/types/gql-page.types';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };
const SYNC_FAILED_MESSAGE =
  'ARM services could not be synced. SLA Monitor may not be configured or reachable; try again or ask an administrator to check it.';

/** ARM Services list, filtered and paged by the backend. Provided by the Resources page. */
@Injectable()
export class ArmServicesService {
  public readonly searchQuery = signal('');
  public readonly projectFilter = signal('');
  public readonly piFilter = signal('');
  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly loading: Signal<boolean>;
  public readonly syncing: Signal<boolean>;
  public readonly tableRows: Signal<readonly ArmService[]>;

  public readonly projectOptions = computed((): FilterOption[] => {
    const seen = new Set<string>();
    const options: FilterOption[] = [{ value: '', label: 'All projects' }];
    for (const s of this._allServices()) {
      if (s.projectId && s.projectName && !seen.has(s.projectId)) {
        seen.add(s.projectId);
        options.push({ value: s.projectId, label: s.projectName });
      }
    }
    return options;
  });

  /** Newest sync time among all services, formatted for the header; empty before the first sync. */
  public readonly lastSyncedDate = computed((): string => {
    const times = this._allServices().flatMap((s) => (s.lastSyncedAt ? [s.lastSyncedAt] : []));
    if (times.length === 0) return '';
    const latest = Math.max(...times.map((t) => new Date(t).getTime()));
    return formatDate(latest, 'd MMM y', 'en-GB');
  });

  public readonly piOptions = computed((): FilterOption[] => [
    { value: '', label: 'All PIs' },
    ...this._pis().map((pi) => ({ value: pi.id, label: pi.code })),
  ]);

  public readonly totalPages = computed(() => Math.max(1, this.tableMeta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.tableMeta().totalElements),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  private readonly _services = signal<readonly ArmService[]>([]);
  private readonly _allServices = signal<readonly ArmService[]>([]);
  private readonly _pis = signal<readonly { id: string; code: string }[]>([]);
  private readonly _loading = signal(false);
  private readonly _syncing = signal(false);
  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  constructor() {
    this.loading = this._loading.asReadonly();
    this.syncing = this._syncing.asReadonly();
    this.tableRows = this._services.asReadonly();
  }

  public async load(): Promise<void> {
    await Promise.all([this.loadFilterOptions(), this.fetchFiltered()]);
  }

  public async sync(): Promise<void> {
    if (this._syncing()) return;
    this._syncing.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.mutate<SyncArmServicesResponse, Record<string, never>>({
          mutation: SYNC_ARM_SERVICES,
        }),
      );
      await this.load();
      this._toast.success(result.data?.syncArmServices.message ?? 'ARM services synced.');
    } catch {
      // The server's own reason is already shown by the global error handler.
      this._toast.error(SYNC_FAILED_MESSAGE);
    } finally {
      this._syncing.set(false);
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
  }

  public onSearchSubmit(value: string): Promise<void> {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  public onProjectFilter(value: string): Promise<void> {
    this.projectFilter.set(value);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  public onPiFilter(value: string): Promise<void> {
    this.piFilter.set(value);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  public goToPage(page: number): Promise<void> {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
    return this.fetchFiltered();
  }

  public nextPage(): Promise<void> {
    return this.goToPage(this.currentPage() + 1);
  }

  public prevPage(): Promise<void> {
    return this.goToPage(this.currentPage() - 1);
  }

  public setPageSize(size: number): Promise<void> {
    this.pageSize.set(size);
    this.currentPage.set(1);
    return this.fetchFiltered();
  }

  /**
   * Grafana dashboards of one project's services for a PI, for linking from the score form.
   * Uses the backend's link, or builds one from the environment's dashboard URL when the backend
   * sends none. Empty when neither exists or the request fails.
   */
  public async fetchDashboardLinks(
    projectId: string,
    piPeriodId: string,
    period?: { startDate: string; endDate: string | null },
  ): Promise<readonly ArmDashboardLink[]> {
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetArmServicesResponse>({
          query: GET_ARM_SERVICES,
          variables: { input: { projectId, piPeriodId, page: LARGE_PAGE } },
          fetchPolicy: 'network-only',
          context: { silentBadRequest: true, silentNotFound: true },
        }),
      );
      return (result.data?.armServices.content ?? []).flatMap((s) => this.dashboardLink(s, period));
    } catch {
      return [];
    }
  }

  /** Project options come from the unfiltered list; PI options from the PI periods. */
  private async loadFilterOptions(): Promise<void> {
    try {
      const [services, pis] = await Promise.all([
        firstValueFrom(
          this._apollo.query<GetArmServicesResponse>({
            query: GET_ARM_SERVICES,
            variables: { input: { page: LARGE_PAGE } },
            fetchPolicy: 'network-only',
          }),
        ),
        firstValueFrom(
          this._apollo.query<{ piPeriods: { content: { id: string; code: string }[] } }>({
            query: GET_PI_PERIODS,
            variables: { input: { page: LARGE_PAGE } },
          }),
        ),
      ]);
      this._allServices.set((services.data?.armServices.content ?? []).map(this.mapService));
      this._pis.set(pis.data?.piPeriods?.content ?? []);
    } catch {
      this._allServices.set([]);
      this._pis.set([]);
    }
  }

  private async fetchFiltered(): Promise<void> {
    this._loading.set(true);
    try {
      const result = await firstValueFrom(
        this._apollo.query<GetArmServicesResponse>({
          query: GET_ARM_SERVICES,
          variables: {
            input: {
              name: this.searchQuery() || undefined,
              projectId: this.projectFilter() || undefined,
              piPeriodId: this.piFilter() || undefined,
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!result.data) return;
      this._services.set(result.data.armServices.content.map(this.mapService));
      this.tableMeta.set(result.data.armServices.meta ?? EMPTY_PAGE_META);
    } catch {
      this._toast.error('Failed to load ARM services.');
    } finally {
      this._loading.set(false);
    }
  }

  private dashboardLink(
    s: GqlArmService,
    period?: { startDate: string; endDate: string | null },
  ): ArmDashboardLink[] {
    const url =
      s.dashboardUrl ??
      buildStabilityDashboardUrl(stabilityDashboardBaseUrl(environment), s.serviceName, period);
    return url ? [{ name: s.serviceName, url }] : [];
  }

  private mapService(gql: GqlArmService): ArmService {
    return {
      id: gql.id,
      name: gql.serviceName,
      projectId: gql.project?.id ?? null,
      projectName: gql.project?.name ?? null,
      lastSyncedAt: gql.lastSyncedAt,
      dashboardUrl: gql.dashboardUrl,
    };
  }
}
