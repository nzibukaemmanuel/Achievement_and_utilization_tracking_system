import { Injectable, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { PageMeta } from '@core/types/gql-page.types';
import type {
  EarnedBonusItem,
  EarnedBonusLoadParams,
  MonthlyEarnedBonusItem,
} from '@core/types/bonus-scores.types';
import {
  GET_EARNED_BONUSES,
  GET_MONTHLY_EARNED_BONUSES,
} from '@graphql/queries/bonus-scores.queries';
import type {
  BonusComputeSkip,
  GetBonusComputeSkipsResponse,
  GetBonusComputeSkipsVars,
} from '@core/types/bonus-calculator.types';
import {
  GET_BONUS_COMPUTE_SKIPS,
  GET_INDIVIDUAL_MONTHLY_SCORES,
} from '@graphql/queries/bonus-calculator.queries';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from '@graphql/mutations/bonus-calculator.mutations';

const EXPORT_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class BonusScoresService {
  public readonly bonuses = signal<EarnedBonusItem[]>([]);
  public readonly bonusesLoading = signal(false);
  public readonly bonusesMeta = signal<PageMeta>({
    totalElements: 0,
    totalPages: 1,
    currentPage: 0,
  });
  public readonly monthlyEarnedBonuses = signal<MonthlyEarnedBonusItem[]>([]);
  public readonly monthlyLoading = signal(false);
  public readonly seniorityMap = signal<Map<string, string>>(new Map());
  public readonly projectMap = signal<Map<string, string>>(new Map());
  public readonly lastComputedAt = signal<string | null>(null);
  public readonly computing = signal(false);

  private readonly _apollo = inject(Apollo);

  public async loadEarnedBonuses(params: EarnedBonusLoadParams = {}): Promise<void> {
    this.bonusesLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query({
          query: GET_EARNED_BONUSES,
          variables: {
            input: {
              bonusPeriodId: params.bonusPeriodId ?? null,
              search: params.search ?? null,
              page: {
                page: (params.page ?? 1) - 1,
                pageSize: params.pageSize ?? 10,
                sortBy: 'amount',
                sortDirection: 'DESC',
              },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this.bonuses.set(data.piEarnedBonuses.content);
        this.bonusesMeta.set(data.piEarnedBonuses.meta);
      }
    } finally {
      this.bonusesLoading.set(false);
    }
  }

  /**
   * Loads every page of earned bonuses matching the params, so they can be filtered by country
   * and paginated in the browser (the API has no country filter). The page meta is left untouched.
   */
  public async loadAllEarnedBonuses(params: EarnedBonusLoadParams = {}): Promise<void> {
    this.bonusesLoading.set(true);
    try {
      const items: EarnedBonusItem[] = [];
      let page = 0;
      let totalPages = 1;
      do {
        // Each page is needed before the next one is requested, so they are fetched in order.
        // eslint-disable-next-line no-await-in-loop
        const { data } = await firstValueFrom(
          this._apollo.query({
            query: GET_EARNED_BONUSES,
            variables: {
              input: {
                bonusPeriodId: params.bonusPeriodId ?? null,
                search: params.search ?? null,
                page: { page, pageSize: 100, sortBy: 'amount', sortDirection: 'DESC' },
              },
            },
            fetchPolicy: 'network-only',
          }),
        );
        if (!data) return;
        items.push(...data.piEarnedBonuses.content);
        totalPages = data.piEarnedBonuses.meta.totalPages;
        page++;
      } while (page < totalPages);
      this.bonuses.set(items);
    } finally {
      this.bonusesLoading.set(false);
    }
  }

  /**
   * Returns every earned bonus of the period without touching the page's own list, for an export
   * that must cover more than the page on screen. Rejects when a page comes back empty, so a file
   * is never built from partial data.
   */
  public async fetchAllEarnedBonuses(bonusPeriodId: string | null): Promise<EarnedBonusItem[]> {
    const items: EarnedBonusItem[] = [];
    let page = 0;
    let totalPages = 1;
    do {
      // Each page is needed before the next one is requested, so they are fetched in order.
      // eslint-disable-next-line no-await-in-loop
      const { data } = await firstValueFrom(
        this._apollo.query({
          query: GET_EARNED_BONUSES,
          variables: {
            input: {
              bonusPeriodId,
              search: null,
              page: { page, pageSize: EXPORT_PAGE_SIZE, sortBy: 'amount', sortDirection: 'DESC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) throw new Error('No earned bonuses data returned');
      items.push(...data.piEarnedBonuses.content);
      totalPages = data.piEarnedBonuses.meta.totalPages;
      page++;
    } while (page < totalPages);
    return items;
  }

  /**
   * Returns every row the bonus calculation skipped for the period: the calculation's warnings.
   * Rejects on a failed request so an export never silently drops them.
   */
  public async fetchComputeSkips(bonusPeriodId: string | null): Promise<BonusComputeSkip[]> {
    if (!bonusPeriodId) return [];
    const items: BonusComputeSkip[] = [];
    let page = 0;
    let totalPages = 1;
    do {
      // Each page is needed before the next one is requested, so they are fetched in order.
      // eslint-disable-next-line no-await-in-loop
      const { data } = await firstValueFrom(
        this._apollo.query<GetBonusComputeSkipsResponse, GetBonusComputeSkipsVars>({
          query: GET_BONUS_COMPUTE_SKIPS,
          variables: { bonusPeriodId, page: { page, pageSize: EXPORT_PAGE_SIZE } },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) throw new Error('No skipped rows data returned');
      items.push(...data.bonusComputeSkips.content);
      totalPages = data.bonusComputeSkips.meta.totalPages;
      page++;
    } while (page < totalPages);
    return items;
  }

  /** Every monthly earned bonus of the period; they carry the position of every employee. */
  private async _fetchAllMonthlyEarnedBonuses(
    bonusPeriodId: string | null,
  ): Promise<MonthlyEarnedBonusItem[]> {
    const items: MonthlyEarnedBonusItem[] = [];
    let page = 0;
    let totalPages = 1;
    do {
      // Each page is needed before the next one is requested, so they are fetched in order.
      // eslint-disable-next-line no-await-in-loop
      const { data } = await firstValueFrom(
        this._apollo.query({
          query: GET_MONTHLY_EARNED_BONUSES,
          variables: {
            input: {
              bonusPeriodId,
              employeeId: null,
              periodMonth: null,
              page: { page, pageSize: 100, sortBy: 'employeeId', sortDirection: 'ASC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (!data) break;
      items.push(
        ...data.monthlyEarnedBonuses.content.flatMap((group) => [group.primary, ...group.extras]),
      );
      totalPages = data.monthlyEarnedBonuses.meta.totalPages;
      page++;
    } while (page < totalPages);
    return items;
  }

  public async loadEnrichmentData(bonusPeriodId: string | null): Promise<void> {
    const monthlyBonuses = this._fetchAllMonthlyEarnedBonuses(bonusPeriodId);
    const { data } = await firstValueFrom(
      this._apollo.query({
        query: GET_INDIVIDUAL_MONTHLY_SCORES,
        variables: {
          input: {
            bonusPeriodId,
            page: { page: 0, pageSize: 1000, sortBy: 'periodYear', sortDirection: 'ASC' },
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    if (data) {
      const seniorityMap = new Map<string, string>();
      const projectMap = new Map<string, string>();
      const sorted = [...data.individualMonthlyScores.content].sort(
        (a, b) =>
          a.primary.periodYear - b.primary.periodYear ||
          a.primary.periodMonth - b.primary.periodMonth,
      );
      let latestComputedAt: string | null = null;
      sorted.forEach((group) => {
        seniorityMap.set(group.employeeId, group.primary.seniorityLevel);
        projectMap.set(group.employeeId, group.primary.project.name);
        if (group.primary.computedAt) latestComputedAt = group.primary.computedAt;
      });
      // Employees without a project assignment have no computed score, so their position comes
      // from their monthly earned bonuses instead (the latest month wins).
      const bonuses = (await monthlyBonuses).sort(
        (x, y) => x.periodYear - y.periodYear || x.periodMonth - y.periodMonth,
      );
      const fromBonuses = new Map<string, string>();
      bonuses.forEach((item) => {
        if (item.seniorityLevel) fromBonuses.set(item.employee.id, item.seniorityLevel);
      });
      fromBonuses.forEach((level, employeeId) => {
        if (!seniorityMap.has(employeeId)) seniorityMap.set(employeeId, level);
      });
      this.seniorityMap.set(seniorityMap);
      this.projectMap.set(projectMap);
      if (latestComputedAt) this.lastComputedAt.set(latestComputedAt);
    }
  }

  public async computeScores(bonusPeriodId: string): Promise<void> {
    this.computing.set(true);
    try {
      await firstValueFrom(
        this._apollo.mutate({
          mutation: COMPUTE_INDIVIDUAL_MONTHLY_SCORES,
          variables: { bonusPeriodId },
        }),
      );
    } finally {
      this.computing.set(false);
    }
  }

  public async loadMonthlyEarnedBonuses(params: {
    bonusPeriodId?: string | null;
    employeeId?: string | null;
  }): Promise<void> {
    this.monthlyLoading.set(true);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query({
          query: GET_MONTHLY_EARNED_BONUSES,
          variables: {
            input: {
              bonusPeriodId: params.bonusPeriodId ?? null,
              employeeId: params.employeeId ?? null,
              page: { page: 0, pageSize: 12, sortBy: 'periodMonth', sortDirection: 'ASC' },
            },
          },
          fetchPolicy: 'network-only',
        }),
      );
      if (data) {
        this.monthlyEarnedBonuses.set(
          data.monthlyEarnedBonuses.content.flatMap((group) => [group.primary, ...group.extras]),
        );
      }
    } finally {
      this.monthlyLoading.set(false);
    }
  }
}
